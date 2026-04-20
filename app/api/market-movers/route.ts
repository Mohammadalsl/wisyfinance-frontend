import { NextResponse } from "next/server";

type MarketMover = {
  symbol: string;
  name: string;
  changePercent: number;
  price: number;
  /** Exchange code: TADAWUL, NYSE, NASDAQ, LSE, HKEX */
  exchange?: string;
};

const MOCK_GAINERS: MarketMover[] = [
  { symbol: "2222", name: "شركة أرامكو", changePercent: 1.2, price: 45.5, exchange: "TADAWUL" },
  { symbol: "1120", name: "البنك الأهلي", changePercent: 0.9, price: 52.3, exchange: "TADAWUL" },
  { symbol: "1010", name: "سابك", changePercent: 0.6, price: 78.2, exchange: "TADAWUL" },
  { symbol: "2380", name: "شركة بيترورابغ", changePercent: 0.5, price: 12.4, exchange: "TADAWUL" },
  { symbol: "1212", name: "شركة الرياض", changePercent: 0.4, price: 34.6, exchange: "TADAWUL" },
  { symbol: "AAPL", name: "Apple Inc.", changePercent: 0.85, price: 189.25, exchange: "NASDAQ" },
  { symbol: "MSFT", name: "Microsoft", changePercent: 0.55, price: 378.9, exchange: "NASDAQ" },
  { symbol: "JPM", name: "JPMorgan Chase", changePercent: 0.35, price: 198.4, exchange: "NYSE" },
  { symbol: "HSBA", name: "HSBC Holdings", changePercent: 0.28, price: 6.42, exchange: "LSE" },
  { symbol: "0700", name: "Tencent", changePercent: 0.62, price: 320.5, exchange: "HKEX" },
];

const MOCK_LOSERS: MarketMover[] = [
  { symbol: "4030", name: "البنك السعودي الفرنسي", changePercent: -0.8, price: 28.9, exchange: "TADAWUL" },
  { symbol: "2380", name: "شركة بيترورابغ", changePercent: -0.6, price: 12.4, exchange: "TADAWUL" },
  { symbol: "1212", name: "شركة الرياض", changePercent: -0.4, price: 34.6, exchange: "TADAWUL" },
  { symbol: "1120", name: "البنك الأهلي", changePercent: -0.3, price: 52.3, exchange: "TADAWUL" },
  { symbol: "1010", name: "سابك", changePercent: -0.2, price: 78.2, exchange: "TADAWUL" },
  { symbol: "TSLA", name: "Tesla Inc.", changePercent: -1.1, price: 242.3, exchange: "NASDAQ" },
  { symbol: "XOM", name: "Exxon Mobil", changePercent: -0.45, price: 104.2, exchange: "NYSE" },
  { symbol: "BP", name: "BP plc", changePercent: -0.32, price: 4.85, exchange: "LSE" },
  { symbol: "9988", name: "Alibaba", changePercent: -0.78, price: 78.2, exchange: "HKEX" },
];

async function fetchRealMarketData(): Promise<{ gainers: MarketMover[]; losers: MarketMover[] } | null> {
  const apiUrl = process.env.MARKET_DATA_SOURCE_URL;
  const apiKey = process.env.MARKET_DATA_API_KEY;

  if (!apiUrl && !apiKey) {
    return null; // No API configured, will use mock
  }

  try {
    // Example: Fetch from external API
    // This is a placeholder - replace with actual API integration
    const response = await fetch(apiUrl || "", {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      next: { revalidate: 20 }, // Revalidate every 20 seconds
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    // Transform API response to our format
    // This is a placeholder - adjust based on actual API response structure
    return {
      gainers: data.gainers || [],
      losers: data.losers || [],
    };
  } catch (error) {
    if (process.env.NODE_ENV === "development") console.error("Market data fetch error:", error);
    return null;
  }
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse("Not Found", { status: 404 });
  }
  try {
    const realData = await fetchRealMarketData();
    const useMock = !realData;

    if (useMock) {
      // Add slight randomization to mock data to simulate real-time updates
      const randomize = (value: number, variance: number = 0.1) => {
        const change = (Math.random() - 0.5) * variance;
        return value + change;
      };

      const gainers = MOCK_GAINERS.map((stock) => ({
        ...stock,
        changePercent: randomize(stock.changePercent, 0.05),
        price: randomize(stock.price, 0.5),
      }));

      const losers = MOCK_LOSERS.map((stock) => ({
        ...stock,
        changePercent: randomize(stock.changePercent, 0.05),
        price: randomize(stock.price, 0.5),
      }));

      return NextResponse.json({
        gainers,
        losers,
        isMock: true,
        isDev: true,
        fetched_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      gainers: realData.gainers,
      losers: realData.losers,
      isMock: false,
      fetched_at: new Date().toISOString(),
    });
  } catch {
    // Fallback to mock data on error (dev route only)
    return NextResponse.json({
      gainers: MOCK_GAINERS,
      losers: MOCK_LOSERS,
      isMock: true,
      error: true,
      fetched_at: new Date().toISOString(),
    });
  }
}
