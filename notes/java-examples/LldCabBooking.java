/**
 * Cab booking slice: nearest available driver within a radius, a ride state machine, a pricing strategy with surge,
 * and one driver per ride enforced by compareAndSet on the driver's status. The race at the end uses virtual threads
 * and prints only the count of winners, which is deterministic. Fares are in paise.
 * Run: java notes/java-examples/LldCabBooking.java
 */
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

public class LldCabBooking {
    record Location(double x, double y) { double km(Location o) { return Math.hypot(x - o.x, y - o.y); } }
    enum DriverStatus { AVAILABLE, ON_RIDE, OFFLINE }
    enum RideStatus { REQUESTED, ACCEPTED, STARTED, COMPLETED, CANCELLED, NO_DRIVER }

    static final class Driver {
        final String id; volatile Location at;
        final AtomicReference<DriverStatus> status = new AtomicReference<>(DriverStatus.AVAILABLE);
        Driver(String id, Location at) { this.id = id; this.at = at; }
        boolean claim() { return status.compareAndSet(DriverStatus.AVAILABLE, DriverStatus.ON_RIDE); }
        void release() { status.set(DriverStatus.AVAILABLE); }
    }

    interface Pricing { long fare(double km, int minutes); }
    record SurgePricing(long base, long perKm, long perMinute, double surge) implements Pricing {
        public long fare(double km, int minutes) { return Math.round((base + perKm * km + perMinute * minutes) * surge); }
    }

    static final class Ride {
        final String id; final String rider; final Location from, to; Driver driver; RideStatus status = RideStatus.REQUESTED; long fare;
        Ride(String id, String rider, Location from, Location to) { this.id = id; this.rider = rider; this.from = from; this.to = to; }
    }

    static final class RideService {
        private final List<Driver> drivers = new ArrayList<>();
        private final double radiusKm;
        private Pricing pricing;
        private final AtomicInteger seq = new AtomicInteger();

        RideService(double radiusKm, Pricing pricing) { this.radiusKm = radiusKm; this.pricing = pricing; }
        void add(Driver d) { drivers.add(d); }
        void setPricing(Pricing p) { pricing = p; }

        /** Tries candidates nearest first; a failed claim means another request won that driver, so try the next. */
        Ride request(String rider, Location from, Location to) {
            Ride ride = new Ride("R" + seq.incrementAndGet(), rider, from, to);
            List<Driver> near = drivers.stream().filter(d -> d.status.get() == DriverStatus.AVAILABLE && d.at.km(from) <= radiusKm)
                .sorted(Comparator.comparingDouble((Driver d) -> d.at.km(from)).thenComparing(d -> d.id)).toList();
            for (Driver d : near) if (d.claim()) { ride.driver = d; ride.status = RideStatus.ACCEPTED; return ride; }
            ride.status = RideStatus.NO_DRIVER;
            return ride;
        }

        String start(Ride r) {
            if (r.status != RideStatus.ACCEPTED) return r.id + " start rejected in " + r.status;
            r.status = RideStatus.STARTED; return r.id + " -> STARTED";
        }

        String complete(Ride r, int minutes) {
            if (r.status != RideStatus.STARTED) return r.id + " complete rejected in " + r.status;
            r.fare = pricing.fare(r.from.km(r.to), minutes);
            r.status = RideStatus.COMPLETED; r.driver.at = r.to; r.driver.release();
            return r.id + " -> COMPLETED fare paise " + r.fare;
        }

        String cancel(Ride r) {
            if (r.status != RideStatus.REQUESTED && r.status != RideStatus.ACCEPTED) return r.id + " cancel rejected in " + r.status;
            r.status = RideStatus.CANCELLED; if (r.driver != null) r.driver.release();
            return r.id + " -> CANCELLED";
        }
    }

    static String show(Ride r) { return r.id + " " + r.rider + " " + r.status + (r.driver == null ? " no driver" : " driver " + r.driver.id); }

    public static void main(String[] args) throws Exception {
        RideService svc = new RideService(3.5, new SurgePricing(5_000, 1_200, 200, 1.0));
        svc.add(new Driver("D1", new Location(0, 1)));
        svc.add(new Driver("D2", new Location(2, 0)));
        svc.add(new Driver("D3", new Location(9, 9)));

        Ride r1 = svc.request("asha", new Location(0, 0), new Location(3, 4));
        System.out.println(show(r1));
        System.out.println(svc.complete(r1, 12));
        System.out.println(svc.start(r1));
        System.out.println(svc.complete(r1, 12));
        System.out.println(svc.cancel(r1));

        Ride r2 = svc.request("ravi", new Location(2, 1), new Location(2, 5));
        System.out.println(show(r2));
        Ride r3 = svc.request("meera", new Location(2, 1), new Location(0, 0));
        System.out.println(show(r3));
        Ride r4 = svc.request("kabir", new Location(2, 1), new Location(0, 0));
        System.out.println(show(r4));
        System.out.println(svc.cancel(r3));
        Ride r5 = svc.request("kabir", new Location(2, 1), new Location(0, 0));
        System.out.println(show(r5));
        svc.setPricing(new SurgePricing(5_000, 1_200, 200, 1.5));
        System.out.println(svc.start(r2));
        System.out.println(svc.complete(r2, 10));

        Driver solo = new Driver("D9", new Location(0, 0));
        AtomicInteger wins = new AtomicInteger();
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 8; i++) pool.submit(() -> { if (solo.claim()) wins.incrementAndGet(); });
        }
        System.out.println("8 concurrent claims on D9, winners " + wins.get() + ", status " + solo.status.get());
    }
}
