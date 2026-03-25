package handlers

import (
	"database/sql"
	"net/http"
	"os"
	_ "github.com/go-sql-driver/mysql"
)

func GetData(w http.ResponseWriter, r *http.Request) {

	if r.Method != "POST" && r.Method != "OPTIONS" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	//CORS
	allowedOrigins := map[string]bool{
		"http://localhost:3000": true,
		"http://localhost:5173": true,
	}
	origin := r.Header.Get("Origin")
	if allowedOrigins[origin] {
		w.Header().Set("Access-Control-Allow-Origin", origin)
	}
	w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS, PUT, DELETE")
	w.Header().Set("Access-Control-Allow-Credentials", "true")
	w.Header().Set("Access-Control-Allow-Headers", "Accept, Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	db, err := sql.Open("mysql", os.Getenv("DSN"))
	if err != nil {
		http.Error(w, "Database connection error", http.StatusInternalServerError)
		return
	}	
	
	rows, err := db.Query("SELECT id, owner_id, title, price FROM products")
	if err != nil {
		http.Error(w, "Database query error", http.StatusInternalServerError)
		return
	}
	defer rows.Close()
}