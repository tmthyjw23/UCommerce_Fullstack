package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/golang-jwt/jwt/v5"
)

// --- JWT SETUP (Sama persis dengan gayamu) ---
type Claims struct {
	Username string `json:"USERNAME"`
	Role     string `json:"ROLE"`
	jwt.RegisteredClaims
}

func GenerateJWT(username string, role string) (string, error) {
	var jwtKey = []byte(os.Getenv("JWT"))
	expirationTime := time.Now().Add(24 * time.Hour) // Dibuat 24 jam agar kamu tidak perlu sering login saat testing

	claims := Claims{
		Username: username,
		Role:     role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Issuer:    "ucommerce-api",
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtKey)
}

func ValidateToken(tokenString string) (*Claims, error) {
	claims := &Claims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return []byte(os.Getenv("JWT")), nil
	})

	if err != nil || !token.Valid {
		return nil, err
	}
	return claims, nil
}


// --- HANDLER LOGIN ---
func LoginAttempt(w http.ResponseWriter, r *http.Request) {
	// Setup CORS (Jika belum pakai middleware global)
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	dsn := os.Getenv("DSN")
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		http.Error(w, "Database connection error", http.StatusInternalServerError)
		return
	}
	defer db.Close()

	var input struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Cek di tabel login_account
	var dbUser, dbPass, dbRole string
	err = db.QueryRow("SELECT USERNAME, PASSWORD, ROLE FROM login_account WHERE USERNAME = ?", input.Username).Scan(&dbUser, &dbPass, &dbRole)

	if err == nil && input.Password == dbPass {
		token, err := GenerateJWT(dbUser, dbRole)
		if err != nil {
			http.Error(w, "Error generating token", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]interface{}{
			"code":    200,
			"message": "Login successful",
			"token":   token,
			"user":    dbUser,
			"role":    dbRole,
		})
	} else {
		http.Error(w, "Invalid username or password", http.StatusUnauthorized)
	}
}


// --- HANDLER REGISTER (Gabungan users dan login_account) ---
func RegisterUser(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	// Data yang dibutuhkan dari Frontend
	body := struct {
		Username string `json:"username"`
		Password string `json:"password"`
		Name     string `json:"name"`
		Email    string `json:"email"`
	}{}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		http.Error(w, "Format JSON tidak valid", http.StatusBadRequest)
		return
	}

	dsn := os.Getenv("DSN")
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	defer db.Close()

	// 1. Insert ke tabel login_account (untuk Autentikasi)
	stmtLogin, err := db.Prepare("INSERT INTO login_account (USERNAME, PASSWORD, ROLE) VALUES (?, ?, 'Mahasiswa')")
	if err != nil {
		http.Error(w, "Gagal menyiapkan query login", http.StatusInternalServerError)
		return
	}
	_, err = stmtLogin.Exec(body.Username, body.Password)
	if err != nil {
		http.Error(w, "Username mungkin sudah dipakai", http.StatusConflict)
		return
	}

	// 2. Insert ke tabel users (untuk Profil)
	stmtUser, err := db.Prepare("INSERT INTO users (name, email) VALUES (?, ?)")
	if err != nil {
		http.Error(w, "Gagal menyiapkan query user", http.StatusInternalServerError)
		return
	}
	_, err = stmtUser.Exec(body.Name, body.Email)
	if err != nil {
		http.Error(w, "Email mungkin sudah dipakai", http.StatusConflict)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"code":    201,
		"message": "Registrasi berhasil",
	})
}