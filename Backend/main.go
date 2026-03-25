package main

import (
	"fmt"
	"net/http"
	"Backend/routes"
	
	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables
	godotenv.Load()

	// Setup semua routes
	routes.SetupRoutes()

	// Jalankan server
	fmt.Println("Server is running on http://localhost:8080")
	http.ListenAndServe(":8080", nil)
}