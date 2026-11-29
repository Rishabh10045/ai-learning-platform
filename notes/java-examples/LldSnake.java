/**
 * Snake on a fixed board. Food, growth and a wall are deterministic. Ladders are not in this slice.
 * Not thread-safe; the game is one turn at a time.
 * Run: java notes/java-examples/LldSnake.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashSet;
import java.util.Set;

public class LldSnake {
    public static void main(String[] args) {
        Game game = new Game(4, 1, 1);
        System.out.println(game.step(1, 0));
        System.out.println(game.step(1, 0));
        System.out.println(game.step(0, 1));
        System.out.println(game.step(-1, 0));
    }
}

final class Game {
    private final int size;
    private final Deque<int[]> body = new ArrayDeque<>();
    private final Set<String> occupied = new HashSet<>();
    private int foodX;
    private int foodY;
    private boolean alive = true;

    Game(int size, int foodX, int foodY) {
        this.size = size;
        this.foodX = foodX;
        this.foodY = foodY;
        body.addFirst(new int[] {0, 0});
        occupied.add("0,0");
    }

    String step(int dx, int dy) {
        if (!alive) return "dead";
        int[] head = body.peekFirst();
        int x = head[0] + dx;
        int y = head[1] + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) {
            alive = false;
            return "wall";
        }
        boolean eat = x == foodX && y == foodY;
        if (!eat) {
            int[] tail = body.removeLast();
            occupied.remove(tail[0] + "," + tail[1]);
        }
        if (occupied.contains(x + "," + y)) {
            alive = false;
            return "self";
        }
        body.addFirst(new int[] {x, y});
        occupied.add(x + "," + y);
        if (eat) {
            foodX = -1;
            return "eat length " + body.size();
        }
        return "move " + x + "," + y + " length " + body.size();
    }
}
