import java.util.*;
import java.util.function.*;

// Generics: type erasure, PECS (producer extends, consumer super), bounded types and a generic method.
public class JavaGenericsBounds {
    // Producer extends: we only READ numbers out of the list.
    static double sum(List<? extends Number> xs) { double t = 0; for (Number n : xs) t += n.doubleValue(); return t; }
    // Consumer super: we only WRITE integers into the list.
    static void fill(List<? super Integer> out, int n) { for (int i = 1; i <= n; i++) out.add(i); }
    // Bounded type parameter: T must be comparable to itself.
    static <T extends Comparable<? super T>> T max(Collection<T> xs) {
        Iterator<T> it = xs.iterator(); T best = it.next();
        while (it.hasNext()) { T x = it.next(); if (x.compareTo(best) > 0) best = x; }
        return best;
    }
    static <T, R> List<R> map(List<T> xs, Function<? super T, ? extends R> f) { List<R> r = new ArrayList<>(); for (T x : xs) r.add(f.apply(x)); return r; }

    @SuppressWarnings({"unchecked", "rawtypes"})
    public static void main(String[] args) {
        List<Integer> ints = List.of(3, 9, 4);
        List<Double> doubles = List.of(1.5, 2.5);
        System.out.println("sum ints = " + sum(ints) + ", sum doubles = " + sum(doubles));
        List<Number> sink = new ArrayList<>(); fill(sink, 3);
        List<Object> objects = new ArrayList<>(); fill(objects, 2);
        System.out.println("filled Number list = " + sink + ", Object list = " + objects);
        System.out.println("max = " + max(ints) + ", max word = " + max(List.of("kafka", "redis", "java")));
        System.out.println("lengths = " + map(List.of("spring", "ai"), String::length));
        // Erasure: at runtime both lists have the same class; the type argument is gone.
        System.out.println("same runtime class: " + (new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass()));
        List raw = new ArrayList<>(List.of("x")); raw.add(42);           // raw type: heap pollution, compiler only warns
        try { List<String> strings = raw; String s = strings.get(1); System.out.println(s); }
        catch (ClassCastException e) { System.out.println("ClassCastException at read time, far from the bad write"); }
    }
}
