// SLO arithmetic: an availability SLO defines an error budget; burn rate says how fast you are spending it.
// Multi-window burn-rate alerts page on fast burns and open tickets for slow burns.
public class ResilSloBurnRate {
    public static void main(String[] args) {
        double slo = 99.9; int days = 30;
        double budget = 1 - slo / 100;
        double minutes = days * 24 * 60 * budget;
        System.out.println(String.format("SLO %.1f%% over %d days -> error budget %.1f%% = %.1f minutes of full outage", slo, days, budget * 100, minutes));
        long requests = 50_000_000L;
        System.out.println(String.format("at %,d requests/month that is %,d failed requests allowed", requests, Math.round(requests * budget)));

        double[][] windows = { {1, 1.6}, {6, 0.7}, {24, 0.25}, {72, 0.12} };   // hours, observed error rate %
        for (double[] w : windows) {
            double burn = (w[1] / 100) / budget;
            double hoursToExhaust = days * 24 / burn;
            String action = burn >= 14.4 ? "PAGE (2% of budget in 1 h)" : burn >= 6 ? "PAGE (5% of budget in 6 h)" : burn >= 1 ? "ticket" : "ok";
            System.out.println(String.format("last %2.0fh error rate %.2f%% -> burn rate %.1fx, budget gone in %.0f h -> %s", w[0], w[1], burn, hoursToExhaust, action));
        }
        double spent = 0.62;
        System.out.println(String.format("budget spent this month %.0f%% -> %s", spent * 100, spent > 0.5 ? "slow down risky releases, prioritise reliability work" : "ship normally"));
    }
}
