import java.util.*;
import java.util.function.*;

// Singleton versus prototype versus request scope, and the classic bug: a prototype injected into a singleton
// is created only once. Fix with a provider (ObjectProvider / Provider<T>) or a scoped proxy.
public class JavaBeanScopes {
    static int created = 0;
    static class ShoppingCart { final int id = ++created; final List<String> items = new ArrayList<>(); }

    static class CheckoutServiceBuggy {                                  // singleton holding ONE prototype instance
        final ShoppingCart cart;
        CheckoutServiceBuggy(ShoppingCart cart) { this.cart = cart; }
        ShoppingCart cartFor(String user) { return cart; }
    }
    static class CheckoutServiceFixed {                                  // singleton asking the container each time
        final Supplier<ShoppingCart> provider;
        CheckoutServiceFixed(Supplier<ShoppingCart> provider) { this.provider = provider; }
        ShoppingCart cartFor(String user) { return provider.get(); }
    }
    // Request scope modelled as one instance per request id, held in a map the container clears after the request.
    static final Map<String, ShoppingCart> requestScope = new HashMap<>();
    static ShoppingCart requestCart(String requestId) { return requestScope.computeIfAbsent(requestId, k -> new ShoppingCart()); }

    public static void main(String[] args) {
        CheckoutServiceBuggy buggy = new CheckoutServiceBuggy(new ShoppingCart());
        buggy.cartFor("deepak").items.add("popcorn");
        System.out.println("buggy: ravi sees " + buggy.cartFor("ravi").items + " (cart " + buggy.cartFor("ravi").id + ")");

        CheckoutServiceFixed fixed = new CheckoutServiceFixed(ShoppingCart::new);
        ShoppingCart d = fixed.cartFor("deepak"); d.items.add("popcorn");
        ShoppingCart r = fixed.cartFor("ravi");
        System.out.println("fixed: deepak cart " + d.id + " " + d.items + ", ravi cart " + r.id + " " + r.items);

        ShoppingCart a1 = requestCart("req-1"), a2 = requestCart("req-1"), b1 = requestCart("req-2");
        System.out.println("request scope: same within a request " + (a1 == a2) + ", different across requests " + (a1 != b1));
        requestScope.clear();
        System.out.println("carts created in total: " + created);
    }
}
