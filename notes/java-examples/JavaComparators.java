import java.math.BigDecimal;
import java.util.*;

// Comparable (natural order) and Comparator chains, the compare contract, and two classic bugs.
// Run: java notes/java-examples/JavaComparators.java
public class JavaComparators {
    record Employee(String name, String dept, int salary, Integer rating) implements Comparable<Employee> {
        public int compareTo(Employee o) { return name.compareTo(o.name); }   // natural order: by name
    }

    public static void main(String[] args) {
        List<Employee> staff = new ArrayList<>(List.of(
            new Employee("Ravi", "ENG", 180000, 4), new Employee("Asha", "ENG", 250000, 5),
            new Employee("Neha", "SALES", 150000, null), new Employee("Meera", "ENG", 180000, 3),
            new Employee("Arjun", "SALES", 90000, 4)));

        Collections.sort(staff);
        System.out.println("natural (name): " + staff.stream().map(Employee::name).toList());

        Comparator<Employee> byDeptThenSalaryDesc = Comparator.comparing(Employee::dept)
            .thenComparing(Employee::salary, Comparator.reverseOrder())
            .thenComparing(Employee::name);
        staff.sort(byDeptThenSalaryDesc);
        System.out.println("dept, salary desc, name: " + staff.stream().map(e -> e.dept() + ":" + e.name()).toList());

        staff.sort(Comparator.comparing(Employee::rating, Comparator.nullsLast(Comparator.reverseOrder())));
        System.out.println("rating desc, nulls last: " + staff.stream().map(e -> e.name() + "=" + e.rating()).toList());

        // Bug 1: subtraction comparators overflow.
        Comparator<Integer> broken = (a, b) -> a - b;
        System.out.println("broken (a - b) says MIN_VALUE > 1: " + (broken.compare(Integer.MIN_VALUE, 1) > 0));
        System.out.println("Integer.compare says MIN_VALUE < 1: " + (Integer.compare(Integer.MIN_VALUE, 1) < 0));

        // Bug 2: compareTo inconsistent with equals. BigDecimal("1.0") and ("1.00") compare equal but are not equals.
        Set<BigDecimal> hash = new HashSet<>(List.of(new BigDecimal("1.0"), new BigDecimal("1.00")));
        Set<BigDecimal> tree = new TreeSet<>(List.of(new BigDecimal("1.0"), new BigDecimal("1.00")));
        System.out.println("HashSet size=" + hash.size() + " (equals), TreeSet size=" + tree.size() + " (compareTo)");

        // A TreeMap keyed by a comparator that ignores a field silently merges keys.
        TreeMap<Employee, String> bySalary = new TreeMap<>(Comparator.comparingInt(Employee::salary));
        for (Employee e : staff) bySalary.put(e, e.name());
        System.out.println("TreeMap by salary only keeps " + bySalary.size() + " of " + staff.size() + " employees");
    }
}
