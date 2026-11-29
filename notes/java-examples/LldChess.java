/**
 * Chess slice: king, rook and pawn on an empty board. Illegal moves are rejected. Not a full game and not checkmate search.
 * Run: java notes/java-examples/LldChess.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
public class LldChess {
    public static void main(String[] args) {
        Board board = new Board();
        board.put("e1", new King("white"));
        board.put("a1", new Rook("white"));
        board.put("e2", new Pawn("white"));
        System.out.println(board.move("e1", "e2"));
        System.out.println(board.move("e1", "e3"));
        System.out.println(board.move("a1", "a4"));
        System.out.println(board.move("a1", "b2"));
        System.out.println(board.move("e2", "e4"));
        System.out.println(board.move("e2", "e3"));
    }
}

interface Piece { String tryMove(String from, String to); }

final class King implements Piece {
    private final String colour;
    King(String colour) { this.colour = colour; }
    public String tryMove(String from, String to) {
        int file = Math.abs(to.charAt(0) - from.charAt(0));
        int rank = Math.abs(to.charAt(1) - from.charAt(1));
        return file <= 1 && rank <= 1 && (file + rank) > 0 ? "ok king" : "illegal king";
    }
    public String toString() { return colour + " king"; }
}

final class Rook implements Piece {
    private final String colour;
    Rook(String colour) { this.colour = colour; }
    public String tryMove(String from, String to) {
        boolean sameFile = from.charAt(0) == to.charAt(0);
        boolean sameRank = from.charAt(1) == to.charAt(1);
        return sameFile ^ sameRank ? "ok rook" : "illegal rook";
    }
    public String toString() { return colour + " rook"; }
}

final class Pawn implements Piece {
    private final String colour;
    Pawn(String colour) { this.colour = colour; }
    public String tryMove(String from, String to) {
        if (from.charAt(0) != to.charAt(0)) return "illegal pawn";
        int delta = to.charAt(1) - from.charAt(1);
        if ("white".equals(colour) && delta == 1) return "ok pawn";
        return "illegal pawn";
    }
    public String toString() { return colour + " pawn"; }
}

final class Board {
    private final java.util.Map<String, Piece> squares = new java.util.HashMap<>();
    void put(String square, Piece piece) { squares.put(square, piece); }
    String move(String from, String to) {
        Piece piece = squares.get(from);
        if (piece == null) return "empty " + from;
        if (squares.containsKey(to)) return "occupied " + to;
        String verdict = piece.tryMove(from, to);
        if (!verdict.startsWith("ok")) return verdict;
        squares.remove(from);
        squares.put(to, piece);
        return verdict + " " + from + " " + to;
    }
}
