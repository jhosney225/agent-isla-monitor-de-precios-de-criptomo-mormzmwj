
```javascript
import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";

const client = new Anthropic();

// Cryptocurrency price database
interface CryptoPrice {
  symbol: string;
  name: string;
  price: number;
  lastUpdate: Date;
}

interface PriceAlert {
  symbol: string;
  targetPrice: number;
  condition: "above" | "below";
  triggered: boolean;
}

// Global state
let cryptoPrices: Map<string, CryptoPrice> = new Map();
let priceAlerts: PriceAlert[] = [];
let conversationHistory: Anthropic.Messages.MessageParam[] = [];

// Initialize with some sample data
function initializeCryptoPrices() {
  const initialPrices = [
    { symbol: "BTC", name: "Bitcoin", price: 43250.5 },
    { symbol: "ETH", name: "Ethereum", price: 2280.75 },
    { symbol: "XRP", name: "Ripple", price: 0.52 },
    { symbol: "ADA", name: "Cardano", price: 0.98 },
    { symbol: "SOL", name: "Solana", price: 102.3 },
  ];

  initialPrices.forEach((crypto) => {
    cryptoPrices.set(crypto.symbol, {
      ...crypto,
      lastUpdate: new Date(),
    });
  });
}

// Simulate price updates
function updatePrice(symbol: string, newPrice: number): string {
  const crypto = cryptoPrices.get(symbol);
  if (!crypto) {
    return `Error: Cryptocurrency ${symbol} not found.`;
  }

  const oldPrice = crypto.price;
  const percentChange = ((newPrice - oldPrice) / oldPrice) * 100;
  crypto.price = newPrice;
  crypto.lastUpdate = new Date();

  // Check alerts
  const triggeredAlerts: PriceAlert[] = [];
  priceAlerts.forEach((alert) => {
    if (alert.symbol === symbol) {
      const shouldTrigger =
        (alert.condition === "above" && newPrice >= alert.targetPrice) ||
        (alert.condition === "below" && newPrice <= alert.targetPrice);

      if (shouldTrigger && !alert.triggered) {
        alert.triggered = true;
        triggeredAlerts.push(alert);
      } else if (!shouldTrigger) {
        alert.triggered = false;
      }
    }
  });

  let result = `Updated ${symbol} price from $${oldPrice.toFixed(2)} to $${newPrice.toFixed(2)} (${percentChange > 0 ? "+" : ""}${percentChange.toFixed(2)}%)`;

  if (triggeredAlerts.length > 0) {
    result += `\nALERTS TRIGGERED:\n`;
    triggeredAlerts.forEach((alert) => {
      result += `- ${symbol} price is now ${alert.condition} $${alert.targetPrice}\n`;
    });
  }

  return result;
}

// Get current price
function getPrice(symbol: string): string {
  const crypto = cryptoPrices.get(symbol);
  if (!crypto) {
    return `Error: Cryptocurrency ${symbol} not found.`;
  }
  return `${crypto.name} (${symbol}): $${crypto.price.toFixed(2)} - Last updated: ${crypto.lastUpdate.toLocaleTimeString()}`;
}

// Get all prices
function getAllPrices(): string {
  if (cryptoPrices.size === 0) {
    return "No cryptocurrencies tracked yet.";
  }

  let result = "Current Cryptocurrency Prices:\n";
  cryptoPrices.forEach((crypto) => {
    result += `${crypto.name} (${crypto.symbol}): $${crypto.price.toFixed(2)}\n`;
  });
  return result;
}

// Set price alert
function setPriceAlert(
  symbol: string,
  targetPrice: number,
  condition: string
): string {
  if (!cryptoPrices.has(symbol)) {
    return `Error: Cryptocurrency ${symbol} not found.`;
  }

  if (condition !== "above" && condition !== "below") {
    return "Error: Condition must be 'above' or 'below'.";
  }

  const alert: PriceAlert = {
    symbol,
    targetPrice,
    condition: condition as "above" | "below",
    triggered: false,
  };

  priceAlerts.push(alert);
  return `Alert set: ${symbol} price alert if it goes ${condition} $${targetPrice.toFixed(2)}`;
}

// Remove price alert
function removePriceAlert(symbol: string, targetPrice: number): string {
  const initialLength = priceAlerts.length;
  priceAlerts = priceAlerts.filter(
    (alert) => !(alert.symbol === symbol && alert.targetPrice === targetPrice)
  );

  if (priceAlerts.length < initialLength) {
    return `Removed alert for ${symbol} at $${targetPrice.toFixed(2)}`;
  }
  return `No alert found for ${symbol} at $${targetPrice.toFixed(2)}`;
}

// Get all alerts
function getAlerts(): string {
  if (priceAlerts.length === 0) {
    return "No price alerts set.";
  }

  let result = "Active Price Alerts:\n";
  priceAlerts.forEach((alert) => {
    const status = alert.triggered ? "🔔 TRIGGERED" : "⏰ Waiting";
    result += `- ${alert.symbol} ${alert.condition} $${alert.targetPrice.toFixed(2)} [${status}]\n`;
  });
  return result;
}

// Process tool calls
function processToolCall(toolName: string, toolInput: Record<string, unknown>): string {
  switch (toolName) {
    case "get_price":
      return getPrice