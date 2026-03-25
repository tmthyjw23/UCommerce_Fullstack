package handlers

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"os"

	_ "github.com/go-sql-driver/mysql"
)

// --- STRUCTS ---
// Struct untuk response gabungan data Product dan data User (Penjual)
type ProductDetail struct {
	ID        int    `json:"id"`
	Title     string `json:"title"`
	Price     int    `json:"price"`
	OwnerID   int    `json:"owner_id"`
	OwnerName string `json:"owner_name"` // Hasil dari JOIN tabel users
}

// 1. HANDLER UNTUK MENGAMBIL SEMUA PRODUK (Akan di-fetch oleh Next.js)
func GetCatalog(w http.ResponseWriter, r *http.Request) {
	// Setup CORS agar Next.js diizinikan mengambil data ini
	w.Header().Set("Access-Control-Allow-Origin", "*") 
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	// Koneksi DB (mengikuti style kamu)
	dsn := os.Getenv("DSN")
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		fmt.Println("Koneksi gagal:", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	defer db.Close()

	// Query JOIN: Mengambil data produk beserta nama pemiliknya dari tabel users
	query := `
		SELECT p.id, p.title, p.price, p.owner_id, u.name 
		FROM products p 
		JOIN users u ON p.owner_id = u.id
	`
	rows, err := db.Query(query)
	if err != nil {
		http.Error(w, "Query error", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var catalog []ProductDetail
	for rows.Next() {
		var p ProductDetail
		if err := rows.Scan(&p.ID, &p.Title, &p.Price, &p.OwnerID, &p.OwnerName); err != nil {
			fmt.Println("Scan error:", err)
			continue
		}
		catalog = append(catalog, p)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(catalog)
}

// 2. HANDLER UNTUK MENAMBAH PRODUK BARU
func AddProduct(w http.ResponseWriter, r *http.Request) {
	// Setup CORS
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	// Validasi Token (Menggunakan fungsi ValidateToken milikmu dari data.go)
	tokenString := r.Header.Get("Authorization")
	if len(tokenString) > 7 && tokenString[:7] == "Bearer " {
		tokenString = tokenString[7:]
	} else {
		http.Error(w, "Invalid token format", http.StatusUnauthorized)
		return
	}

	_, err := ValidateToken(tokenString)
	if err != nil {
		http.Error(w, "Invalid token", http.StatusUnauthorized)
		return
	}

	// Decode JSON
	body := struct {
		OwnerID int    `json:"owner_id"`
		Title   string `json:"title"`
		Price   int    `json:"price"`
	}{}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		http.Error(w, "Format JSON tidak valid", http.StatusBadRequest)
		return
	}

	if body.Title == "" || body.Price <= 0 || body.OwnerID == 0 {
		http.Error(w, "Semua field (owner_id, title, price) wajib diisi dengan benar", http.StatusBadRequest)
		return
	}

	// Koneksi DB
	dsn := os.Getenv("DSN")
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	defer db.Close()

	// Query INSERT
	stmt, err := db.Prepare("INSERT INTO products (owner_id, title, price) VALUES (?, ?, ?)")
	if err != nil {
		http.Error(w, "Gagal menyiapkan query", http.StatusInternalServerError)
		return
	}

	_, err = stmt.Exec(body.OwnerID, body.Title, body.Price)
	if err != nil {
		http.Error(w, "Gagal mengeksekusi query", http.StatusInternalServerError)
		return
	}

	res := map[string]interface{}{
		"code":    http.StatusCreated,
		"message": "Produk berhasil ditambahkan",
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(res)
}