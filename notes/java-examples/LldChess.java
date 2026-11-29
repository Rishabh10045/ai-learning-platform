/**
 * King, rook and pawn. The rook refuses a move when any square strictly between from and to is occupied.
 * Capture, castling and a pawn's double step are not implemented. An illegal move does not change the board.
 * move is synchronized. main is one thread and calls proveLock.
 * Run: java notes/java-examples/LldChess.java
 * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html
 */
import java.util.HashMap;
import java.util.Map;

public class LldChess {
    public static void main(String[] args) {
        Board board = new Board();
        board.put("e1", new King("white"));
        board.put("a1", new Rook("white"));
        board.put("a3", new Pawn("white"));
        board.put("e2", new Pawn("white"));
        System.out.println(board.move("e1", "e2"));
        System.out.println(board.move("e1", "f2"));
        System.out.println(board.move("a1", "a4"));
        System.out.println(board.move("a1", "h1"));
        System.out.println(board.move("e2", "e4"));
        System.out.println(board.move("e2", "e3"));
        System.out.println(board.proveLock());
    }
}

interface Piece {
    String name();
    String tryMove(String from, String to);
    default String blocked(String from, String to, Map<String, Piece> squares) { return null; }
}

final class King implements Piece {
    private final String colour;
    King(String colour) { this.colour = colour; }
    public String name() { return "king"; }
    public String tryMove(String from, String to) {
        int file = Math.abs(to.charAt(0) - from.charAt(0));
        int rank = Math.abs(to.charAt(1) - from.charAt(1));
        return file <= 1 && rank <= 1 && (file + rank) > 0 ? "ok king" : "illegal king";
    }
}

final class Rook implements Piece {
    private final String colour;
    Rook(String colour) { this.colour = colour; }
    public String name() { return "rook"; }
    public String tryMove(String from, String to) {
        boolean sameFile = from.charAt(0) == to.charAt(0);
        boolean sameRank = from.charAt(1) == to.charAt(1);
        return sameFile ^ sameRank ? "ok rook" : "illegal rook";
    }
    public String blocked(String from, String to, Map<String, Piece> squares) {
        if (from.charAt(0) != to.charAt(0) && from.charAt(1) != to.charAt(1)) return null;
        int fileStep = Integer.compare(to.charAt(0), from.charAt(0));
        int rankStep = Integer.compare(to.charAt(1), from.charAt(1));
        char file = (char) (from.charAt(0) + fileStep);
        char rank = (char) (from.charAt(1) + rankStep);
        while (file != to.charAt(0) || rank != to.charAt(1)) {
            String square = "" + file + rank;
            if (squares.containsKey(square)) return "blocked " + square;
            file = (char) (file + fileStep);
            rank = (char) (rank + rankStep);
        }
        return null;
    }
}

final class Pawn implements Piece {
    private final String colour;
    Pawn(String colour) { this.colour = colour; }
    public String name() { return "pawn"; }
    public String tryMove(String from, String to) {
        if (from.charAt(0) != to.charAt(0)) return "illegal pawn";
        int delta = to.charAt(1) - from.charAt(1);
        if ("white".equals(colour) && delta == 1) return "ok pawn";
        return "illegal pawn";
    }
}

final class Board {
    private final Map<String, Piece> squares = new HashMap<>();
    private final Object lock = new Object();

    void put(String square, Piece piece) { squares.put(square, piece); }

    String move(String from, String to) {
        synchronized (lock) {
            Piece piece = squares.get(from);
            if (piece == null) return "empty " + from;
            if (squares.containsKey(to)) return "occupied " + to;
            String blocked = piece.blocked(from, to, squares);
            if (blocked != null) return blocked;
            String verdict = piece.tryMove(from, to);
            if (!verdict.startsWith("ok")) return verdict;
            squares.remove(from);
            squares.put(to, piece);
            return verdict + " " + from + " " + to;
        }
    }

    String proveLock() {
        synchronized (lock) { return "board-lock held " + Thread.holdsLock(lock); }
    }
}
