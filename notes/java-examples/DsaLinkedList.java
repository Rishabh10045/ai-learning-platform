import java.util.*;

// Linked lists: a dummy head removes edge cases at the front, fast/slow pointers find middles and cycles, and
// in-place reversal re-points next links with prev/cur/next. Draw the pointers before coding.
public class DsaLinkedList {
    static final class Node { int val; Node next; Node(int v) { val = v; } }

    static Node of(int... xs) { Node dummy = new Node(0), t = dummy; for (int x : xs) { t.next = new Node(x); t = t.next; } return dummy.next; }
    static String show(Node h) { List<Integer> out = new ArrayList<>(); for (Node n = h; n != null; n = n.next) out.add(n.val); return out.toString(); }

    // LeetCode 19 Remove Nth Node From End: move fast n steps ahead, then move both; slow stops before the target.
    static Node removeNthFromEnd(Node head, int n) {
        Node dummy = new Node(0); dummy.next = head;
        Node fast = dummy, slow = dummy;
        for (int i = 0; i < n; i++) fast = fast.next;
        while (fast.next != null) { fast = fast.next; slow = slow.next; }
        slow.next = slow.next.next;
        return dummy.next;
    }

    // LeetCode 92 Reverse Linked List II: walk to the node before left, then head-insert each next node.
    static Node reverseBetween(Node head, int left, int right) {
        Node dummy = new Node(0); dummy.next = head;
        Node before = dummy;
        for (int i = 1; i < left; i++) before = before.next;
        Node cur = before.next;
        for (int i = left; i < right; i++) {
            Node move = cur.next;
            cur.next = move.next;
            move.next = before.next;
            before.next = move;
        }
        return dummy.next;
    }

    // LeetCode 142 Linked List Cycle II: Floyd. After meeting, a pointer from head and one from the meeting point
    // advance together and meet at the cycle start.
    static Node detectCycle(Node head) {
        Node slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next; fast = fast.next.next;
            if (slow == fast) { Node p = head; while (p != slow) { p = p.next; slow = slow.next; } return p; }
        }
        return null;
    }

    // LeetCode 2 Add Two Numbers: digits in reverse order; carry through a dummy-headed result.
    static Node addTwoNumbers(Node a, Node b) {
        Node dummy = new Node(0), t = dummy;
        int carry = 0;
        while (a != null || b != null || carry != 0) {
            int sum = carry + (a != null ? a.val : 0) + (b != null ? b.val : 0);
            t.next = new Node(sum % 10); t = t.next; carry = sum / 10;
            if (a != null) a = a.next;
            if (b != null) b = b.next;
        }
        return dummy.next;
    }

    public static void main(String[] args) {
        System.out.println("19 removeNthFromEnd([1,2,3,4,5], 2) = " + show(removeNthFromEnd(of(1, 2, 3, 4, 5), 2)));
        System.out.println("92 reverseBetween([1,2,3,4,5], 2, 4) = " + show(reverseBetween(of(1, 2, 3, 4, 5), 2, 4)));
        Node cyc = of(3, 2, 0, -4);
        cyc.next.next.next.next = cyc.next;          // tail points back to the node with value 2
        System.out.println("142 detectCycle(3->2->0->-4->back to 2) starts at value " + detectCycle(cyc).val);
        System.out.println("2 addTwoNumbers([2,4,3], [5,6,4]) = " + show(addTwoNumbers(of(2, 4, 3), of(5, 6, 4))));
    }
}
