// ============================================================
// Types & Interfaces for Analytics Chatbot
// ============================================================

export interface SalesData {
    product: string;
    period: string;
    revenue: number;
    units_sold: number;
    growth_rate: number;
    target: number;
    achievement_rate: number;
    region?: string;
    channel?: string;
}

export interface RevenueData {
    period: string;
    total_revenue: number;
    gross_profit: number;
    net_profit: number;
    profit_margin: number;
    comparison_period?: string;
    growth_vs_last_period?: number;
}

export interface GrowthMetrics {
    product: string;
    current_period: string;
    mom_growth: number;       // Month-over-Month
    yoy_growth: number;       // Year-over-Year
    trend: 'up' | 'down' | 'stable';
    forecast_next_month?: number;
    forecast_confidence?: number;
}

export interface ProductPlan {
    product: string;
    period: string;
    revenue_target: number;
    units_target: number;
    strategies: string[];
    budget_allocation: number;
    kpis: KPI[];
}

export interface KPI {
    name: string;
    target: number;
    unit: string;
    measurement_frequency: string;
}

export interface TopProduct {
    product: string;
    revenue: number;
    growth: number;
    rank: number;
}

export interface ChatMessage {
    role: 'user' | 'model';
    parts: Array<{ text: string }>;
}

export interface FunctionCallResult {
    function_name: string;
    success: boolean;
    data?: unknown;
    error?: string;
}

export interface AnalyticsContext {
    sales?: SalesData[];
    revenue?: RevenueData[];
    growth?: GrowthMetrics[];
    products?: string[];
    period?: string;
}
