/**
 * Food delivery slice: a cart locked to one restaurant, an order state machine with legal transitions only,
 * and assignment of the nearest free delivery partner (grid distance, ties broken by partner id).
 * Prices are in paise as long values. One thread runs main; the dispatcher's methods are synchronized.
 * Run: java notes/java-examples/LldFoodDelivery.java
 */
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class LldFoodDelivery {
    record Point(int x, int y) { int distance(Point o) { return Math.abs(x - o.x) + Math.abs(y - o.y); } }
    record MenuItem(String id, String name, long paise) {}
    record Restaurant(String id, Point at, Map<String, MenuItem> menu) {}

    enum Status {
        PLACED, ACCEPTED, PREPARING, PICKED_UP, DELIVERED, CANCELLED;
        EnumSet<Status> next() {
            return switch (this) {
                case PLACED -> EnumSet.of(ACCEPTED, CANCELLED);
                case ACCEPTED -> EnumSet.of(PREPARING, CANCELLED);
                case PREPARING -> EnumSet.of(PICKED_UP, CANCELLED);
                case PICKED_UP -> EnumSet.of(DELIVERED);
                case DELIVERED, CANCELLED -> EnumSet.noneOf(Status.class);
            };
        }
    }

    static final class Cart {
        private Restaurant restaurant;
        private final Map<MenuItem, Integer> lines = new LinkedHashMap<>();

        String add(Restaurant r, String itemId, int qty) {
            if (restaurant != null && !restaurant.id().equals(r.id())) return "rejected " + itemId + ": cart holds " + restaurant.id();
            MenuItem item = r.menu().get(itemId);
            if (item == null) return "rejected " + itemId + ": not on menu";
            restaurant = r;
            lines.merge(item, qty, Integer::sum);
            return "cart +" + qty + " " + item.name();
        }
        long subtotal() { return lines.entrySet().stream().mapToLong(e -> e.getKey().paise() * e.getValue()).sum(); }
    }

    interface DeliveryFee { long fee(int distance, long subtotal); }
    record FlatPlusDistance(long base, long perUnit, long freeAbove) implements DeliveryFee {
        public long fee(int distance, long subtotal) { return subtotal >= freeAbove ? 0 : base + perUnit * distance; }
    }

    static final class Partner {
        final String id; Point at; String orderId;
        Partner(String id, Point at) { this.id = id; this.at = at; }
    }

    static final class Order {
        final String id; final Restaurant restaurant; final Point to; final long total;
        Status status = Status.PLACED; Partner partner;
        Order(String id, Restaurant r, Point to, long total) { this.id = id; this.restaurant = r; this.to = to; this.total = total; }
    }

    static final class Dispatcher {
        private final List<Partner> partners = new ArrayList<>();
        private final Map<String, Order> orders = new LinkedHashMap<>();
        private final DeliveryFee fees;
        private int seq;

        Dispatcher(DeliveryFee fees) { this.fees = fees; }
        void addPartner(Partner p) { partners.add(p); }

        synchronized Order place(Cart cart, Point to) {
            int d = cart.restaurant.at().distance(to);
            long total = cart.subtotal() + fees.fee(d, cart.subtotal());
            Order o = new Order("O" + (++seq), cart.restaurant, to, total);
            orders.put(o.id, o);
            return o;
        }

        synchronized String move(String orderId, Status to) {
            Order o = orders.get(orderId);
            if (!o.status.next().contains(to)) return orderId + " " + o.status + " -> " + to + " rejected";
            o.status = to;
            if ((to == Status.DELIVERED || to == Status.CANCELLED) && o.partner != null) { o.partner.at = to == Status.DELIVERED ? o.to : o.partner.at; o.partner.orderId = null; }
            return orderId + " -> " + to;
        }

        /** Nearest free partner to the restaurant; check and claim happen under one lock. */
        synchronized String assign(String orderId) {
            Order o = orders.get(orderId);
            Optional<Partner> best = partners.stream().filter(p -> p.orderId == null)
                .min(Comparator.comparingInt((Partner p) -> p.at.distance(o.restaurant.at())).thenComparing(p -> p.id));
            if (best.isEmpty()) return orderId + " waiting: no free partner";
            Partner p = best.get();
            p.orderId = o.id; o.partner = p;
            return orderId + " assigned " + p.id + " at distance " + p.at.distance(o.restaurant.at());
        }
    }

    public static void main(String[] args) {
        Restaurant dosa = new Restaurant("R1", new Point(0, 0), Map.of("masala", new MenuItem("masala", "Masala dosa", 12_000), "coffee", new MenuItem("coffee", "Filter coffee", 4_000)));
        Restaurant pizza = new Restaurant("R2", new Point(5, 5), Map.of("margherita", new MenuItem("margherita", "Margherita", 29_900)));
        Dispatcher d = new Dispatcher(new FlatPlusDistance(2_000, 500, 50_000));
        d.addPartner(new Partner("P2", new Point(1, 1)));
        d.addPartner(new Partner("P1", new Point(1, 1)));
        d.addPartner(new Partner("P3", new Point(4, 4)));

        Cart cart = new Cart();
        System.out.println(cart.add(dosa, "masala", 2));
        System.out.println(cart.add(dosa, "coffee", 1));
        System.out.println(cart.add(pizza, "margherita", 1));
        Order o1 = d.place(cart, new Point(3, 1));
        System.out.println(o1.id + " total paise " + o1.total);
        System.out.println(d.assign(o1.id));
        System.out.println(d.move(o1.id, Status.PICKED_UP));
        System.out.println(d.move(o1.id, Status.ACCEPTED));
        System.out.println(d.move(o1.id, Status.PREPARING));
        System.out.println(d.move(o1.id, Status.PICKED_UP));
        System.out.println(d.move(o1.id, Status.CANCELLED));
        System.out.println(d.move(o1.id, Status.DELIVERED));

        Cart big = new Cart();
        big.add(pizza, "margherita", 2);
        Order o2 = d.place(big, new Point(9, 9));
        System.out.println(o2.id + " total paise " + o2.total);
        System.out.println(d.assign(o2.id));
        Order o3 = d.place(big, new Point(6, 6));
        System.out.println(d.assign(o3.id));
        Order o4 = d.place(big, new Point(6, 6));
        System.out.println(d.assign(o4.id));
        Order o5 = d.place(big, new Point(6, 6));
        System.out.println(d.assign(o5.id));
        System.out.println(d.move(o4.id, Status.CANCELLED));
        System.out.println(d.assign(o5.id));
    }
}
