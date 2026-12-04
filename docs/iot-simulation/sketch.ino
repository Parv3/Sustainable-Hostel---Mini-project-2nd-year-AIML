/*
 * SmartHostel — FUTURE PHYSICAL IMPLEMENTATION (Wokwi ESP32 Simulation Starter)
 * Note: Software MVP runs independently via FastAPI's built-in simulator.
 * No physical hardware is required or claimed connected in the MVP demo.
 */

#include <WiFi.h>
#include <HTTPClient.h>

const char* ssid = "Wokwi-GUEST";
const char* password = "";

// Point this to a publicly reachable tunnel URL (e.g. ngrok) forwarding to localhost:8000
const char* serverUrl = "http://YOUR_PUBLIC_TUNNEL_OR_HOST/api/v1/iot/readings";
const char* deviceToken = "esp32_demo_room_101";

const int PZEM_SIM_PIN = 34;   // Simulates PZEM-004T Energy Meter load (kWh)
const int YFS201_SIM_PIN = 35; // Simulates YF-S201 Water-Flow sensor (Liters)
const int RELAY_PIN = 26;      // Relay / Cutoff LED indicator

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 8000) {
    delay(500);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi Connected! IP: " + WiFi.localIP().toString());
  } else {
    Serial.println("\nWiFi unavailable (offline/gateway blocked). Running in Serial telemetry preview mode.");
  }
}

void loop() {
  int rawElec = analogRead(PZEM_SIM_PIN);
  int rawWater = analogRead(YFS201_SIM_PIN);

  float electricityKwh = (rawElec / 4095.0) * 5.5;
  float waterLiters = (rawWater / 4095.0) * 160.0;

  String payload = String("{\"device_token\":\"") + deviceToken +
                   "\",\"electricity_kwh\":" + String(electricityKwh, 3) +
                   ",\"water_liters\":" + String(waterLiters, 1) + "}";

  Serial.println("Telemetry Payload: " + payload);

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    int httpCode = http.POST(payload);
    if (httpCode > 0) {
      String response = http.getString();
      Serial.println("HTTP " + String(httpCode) + " -> " + response);
      digitalWrite(RELAY_PIN, response.indexOf("\"relay_state\":false") >= 0 ? LOW : HIGH);
    } else {
      Serial.println("HTTP POST error: " + String(httpCode) + " (" + http.errorToString(httpCode) + ")");
    }
    http.end();
  }
  delay(10000);
}
