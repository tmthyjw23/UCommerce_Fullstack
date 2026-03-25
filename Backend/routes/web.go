package routes

import (
	"net/http"
	"Backend/handlers" // Sesuaikan nama module di go.mod kamu
)

func SetupRoutes() {
	// Fitur Auth
	http.HandleFunc("/login", handlers.LoginAttempt)
	http.HandleFunc("/register", handlers.RegisterUser)

	// Fitur U-Commerce
	http.HandleFunc("/catalog", handlers.GetCatalog)
	http.HandleFunc("/add_product", handlers.AddProduct)
}