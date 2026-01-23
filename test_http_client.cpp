#include <httplib.h>
#include <iostream>
#include <string>

int main() {
    std::string url = "http://localhost:8082";
    std::cout << "Creating client with URL: " << url << std::endl;
    
    httplib::Client client(url.c_str());
    client.set_connection_timeout(0, 5000000);  // 5 seconds
    client.set_read_timeout(30, 0);
    
    std::cout << "Sending POST request..." << std::endl;
    
    std::string body = R"({"fen":"rnbqkbnr/pppppppp/8/8/8/2N5/PPPPPPPP/R1BQKBNR b KQkq - 1 1","temperature":0.1,"use_value":true})";
    
    auto res = client.Post("/api/predict_move", body, "application/json");
    
    if (!res) {
        std::cout << "ERROR: No response!" << std::endl;
        return 1;
    }
    
    std::cout << "Response status: " << res->status << std::endl;
    std::cout << "Response body: " << res->body << std::endl;
    
    return 0;
}
