import javax.swing.*;
import javax.swing.border.*;
import java.awt.*;
import java.awt.event.*;
import java.awt.geom.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * CodeKids - un jeu pour apprendre les bases de la programmation (CE1 - CM2).
 *
 * Le joueur assemble des blocs de code (avancer, tourner, répéter) pour guider
 * un robot jusqu'au drapeau en ramassant les étoiles.
 * 10 niveaux : séquences -> virages -> boucles -> boucles imbriquées -> debug.
 * Durée estimée : 40 min à 1 h. La progression est sauvegardée automatiquement.
 *
 * Compilation : javac CodeKids.java
 * Lancement   : java CodeKids      (Java 11 ou plus)
 */
public class CodeKids extends JFrame {

    // ======================= Couleurs & constantes =======================
    static final Color BG     = new Color(236, 244, 255);
    static final Color BLUE   = new Color(52, 120, 246);
    static final Color ORANGE = new Color(245, 140, 30);
    static final Color GREEN  = new Color(46, 170, 90);
    static final Color PURPLE = new Color(142, 84, 233);
    static final Color RED    = new Color(215, 60, 60);
    static final Color GRAY   = new Color(120, 130, 150);
    static final Color DARK   = new Color(40, 50, 80);
    static final Color GOLD   = new Color(255, 196, 0);

    // Directions : 0 = haut, 1 = droite, 2 = bas, 3 = gauche
    static final int[] DX = {0, 1, 0, -1};
    static final int[] DY = {-1, 0, 1, 0};
    static final int MAX_STEPS = 400;
    static final Path SAVE_FILE = Paths.get(System.getProperty("user.home"), ".codekids_progress.txt");

    // ======================= Les niveaux =======================
    // Légende des cartes : S = départ du robot, F = drapeau, * = étoile, # = mur, . = case vide
    static final Level[] LEVELS = {
        new Level("Premiers pas",
            "Amène le robot jusqu'au drapeau !",
            "Un programme est une liste d'ordres exécutés dans l'ordre. Clique plusieurs fois sur « Avancer ».",
            new String[]{
                ".....",
                "S...F",
                "....."},
            1, false, 6, 4, ""),

        new Level("Tourne !",
            "Le robot doit contourner les murs. Utilise les blocs pour tourner.",
            "Avance jusqu'au bout de la ligne, tourne à droite, puis avance encore.",
            new String[]{
                "S...",
                ".##.",
                "...F"},
            1, false, 10, 6, ""),

        new Level("Les étoiles",
            "Ramasse toutes les étoiles, puis va jusqu'au drapeau !",
            "Passe sur les 2 étoiles. Le mur au milieu t'oblige à faire un détour.",
            new String[]{
                "S*..",
                ".#..",
                "..*F"},
            1, false, 12, 7, ""),

        new Level("Répète !",
            "Le couloir est long, mais tu n'as que 4 blocs au maximum !",
            "Utilise « Répéter » : mets « Avancer » dedans, puis règle le nombre de fois avec + et −.",
            new String[]{
                "#########",
                "S*.*.*.*F",
                "#########"},
            1, true, 4, 2, ""),

        new Level("Escalier",
            "Monte l'escalier jusqu'au drapeau en ramassant les étoiles.",
            "Le robot refait toujours le même motif : avancer, tourner à droite, avancer, tourner à gauche. Répète ce motif 4 fois !",
            new String[]{
                "S.###",
                ".*.##",
                "##*.#",
                "###*.",
                "####F"},
            1, true, 8, 5, ""),

        new Level("Le tour du jardin",
            "Fais le tour du jardin, ramasse les étoiles et arrête-toi sur le drapeau.",
            "Pour chaque côté : avancer 4 fois, puis tourner à droite. Il y a 3 côtés à parcourir !",
            new String[]{
                "S...*",
                ".###.",
                ".###.",
                ".###.",
                "F...*"},
            1, true, 9, 6, ""),

        new Level("Deux boucles",
            "Un long chemin en forme de L. Tu n'as que 7 blocs !",
            "Tu peux utiliser plusieurs « Répéter ». Pour sortir d'une boucle, clique sur « Sortir de la boucle ».",
            new String[]{
                "S.*..*",
                "#####.",
                "#####*",
                "#####.",
                "#####F"},
            1, true, 7, 5, ""),

        new Level("Bug !",
            "Ce programme est cassé ! Lance-le, observe où le robot se trompe, puis répare-le.",
            "Un « bug » est une erreur dans un programme. Ici, il y a un bloc en trop : clique sur ✕ pour le supprimer.",
            new String[]{
                "S.*##",
                "##.##",
                "##*.F"},
            1, false, 10, 8, "FFRFFFLFF"),

        new Level("Escalier géant",
            "Un escalier avec de grandes marches. Trouve le bon motif !",
            "Le motif est : avancer 2 fois, tourner à droite, avancer, tourner à gauche. Combien de fois le répéter ?",
            new String[]{
                "S.*####",
                "##.*.##",
                "####.*.",
                "######F"},
            1, true, 9, 6, ""),

        new Level("Boss final",
            "Dernier défi ! Utilise une boucle DANS une boucle (5 blocs maximum).",
            "Fais une boucle ×3. Dedans, mets une autre boucle ×5 avec « Avancer », puis clique sur l'en-tête de la grande boucle pour y ajouter « Tourner à droite ».",
            new String[]{
                "S....*",
                ".####.",
                ".####.",
                ".####.",
                ".####.",
                "F....*"},
            1, true, 5, 4, "")
    };

    // ======================= Modèles =======================
    static class Level {
        final String title, mission, hint, preset;
        final String[] map;
        final int startDir, maxBlocks, par;
        final boolean repeatAllowed;

        Level(String title, String mission, String hint, String[] map, int startDir,
              boolean repeatAllowed, int maxBlocks, int par, String preset) {
            this.title = title; this.mission = mission; this.hint = hint; this.map = map;
            this.startDir = startDir; this.repeatAllowed = repeatAllowed;
            this.maxBlocks = maxBlocks; this.par = par; this.preset = preset;
        }
        int rows() { return map.length; }
        int cols() { return map[0].length(); }
        char at(int x, int y) { return map[y].charAt(x); }
    }

    static abstract class Block { }

    /** Bloc simple : 'F' avancer, 'L' tourner à gauche, 'R' tourner à droite. */
    static class Move extends Block {
        final char type;
        Move(char type) { this.type = type; }
    }

    /** Bloc boucle : répète son contenu N fois. */
    static class Repeat extends Block {
        int count = 2;
        final List<Block> body = new ArrayList<>();
    }

    static int countBlocks(List<Block> list) {
        int n = 0;
        for (Block b : list) {
            n++;
            if (b instanceof Repeat) n += countBlocks(((Repeat) b).body);
        }
        return n;
    }

    // ======================= Composants graphiques =======================
    static String html(String s) {
        return "<html><body style='width:500px'>" + s + "</body></html>";
    }

    static Path2D star(double cx, double cy, double r) {
        Path2D.Double p = new Path2D.Double();
        for (int i = 0; i < 10; i++) {
            double a = -Math.PI / 2 + i * Math.PI / 5;
            double rr = (i % 2 == 0) ? r : r * 0.45;
            double px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
            if (i == 0) p.moveTo(px, py); else p.lineTo(px, py);
        }
        p.closePath();
        return p;
    }

    /** Bouton coloré aux coins arrondis. */
    static class ColorButton extends JButton {
        final Color base;
        ColorButton(String text, Color base) {
            super(text);
            this.base = base;
            setFont(new Font("SansSerif", Font.BOLD, 16));
            setContentAreaFilled(false);
            setFocusPainted(false);
            setBorderPainted(false);
            setOpaque(false);
            setRolloverEnabled(true);
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
            setBorder(new EmptyBorder(9, 16, 9, 16));
        }
        @Override protected void paintComponent(Graphics g0) {
            Graphics2D g = (Graphics2D) g0.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            Color c = !isEnabled() ? new Color(200, 205, 215)
                    : getModel().isPressed() ? base.darker()
                    : getModel().isRollover() ? base.brighter() : base;
            g.setColor(c);
            g.fillRoundRect(0, 0, getWidth(), getHeight(), 18, 18);
            g.setFont(getFont());
            FontMetrics fm = g.getFontMetrics();
            g.setColor(isEnabled() ? Color.WHITE : new Color(120, 125, 135));
            int tx = (getWidth() - fm.stringWidth(getText())) / 2;
            int ty = (getHeight() - fm.getHeight()) / 2 + fm.getAscent();
            g.drawString(getText(), tx, ty);
            g.dispose();
        }
    }

    /** Panneau à fond coloré arrondi (pour les blocs de code). */
    static class BlockPanel extends JPanel {
        final Color color;
        BlockPanel(Color color) { this.color = color; setOpaque(false); }
        @Override protected void paintComponent(Graphics g0) {
            Graphics2D g = (Graphics2D) g0.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setColor(color);
            g.fillRoundRect(0, 0, getWidth(), getHeight(), 16, 16);
            g.dispose();
            super.paintComponent(g0);
        }
    }

    /** Carte de niveau du menu. */
    static class LevelCard extends JButton {
        final int num, stars;
        final String title;
        final boolean locked;
        LevelCard(int num, String title, int stars, boolean locked) {
            this.num = num; this.title = title; this.stars = stars; this.locked = locked;
            setContentAreaFilled(false);
            setBorderPainted(false);
            setFocusPainted(false);
            setEnabled(!locked);
            setRolloverEnabled(true);
            setCursor(Cursor.getPredefinedCursor(locked ? Cursor.DEFAULT_CURSOR : Cursor.HAND_CURSOR));
            setPreferredSize(new Dimension(150, 120));
        }
        @Override protected void paintComponent(Graphics g0) {
            Graphics2D g = (Graphics2D) g0.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            int w = getWidth(), h = getHeight();
            Color fill = locked ? new Color(214, 218, 228) : stars > 0 ? new Color(218, 245, 226) : Color.WHITE;
            Color edge = locked ? new Color(170, 176, 190) : stars > 0 ? GREEN : BLUE;
            g.setColor(fill);
            g.fillRoundRect(2, 2, w - 4, h - 4, 22, 22);
            g.setColor(edge);
            g.setStroke(new BasicStroke(getModel().isRollover() && !locked ? 5f : 3f));
            g.drawRoundRect(2, 2, w - 5, h - 5, 22, 22);

            g.setColor(locked ? new Color(150, 156, 170) : DARK);
            g.setFont(new Font("SansSerif", Font.BOLD, 34));
            FontMetrics fm = g.getFontMetrics();
            g.drawString(String.valueOf(num), (w - fm.stringWidth(String.valueOf(num))) / 2, 44);

            g.setFont(new Font("SansSerif", Font.BOLD, 13));
            fm = g.getFontMetrics();
            g.drawString(title, (w - fm.stringWidth(title)) / 2, 68);

            if (locked) {
                g.setFont(new Font("SansSerif", Font.PLAIN, 12));
                fm = g.getFontMetrics();
                String t = "Verrouillé";
                g.drawString(t, (w - fm.stringWidth(t)) / 2, 98);
            } else {
                for (int i = 0; i < 3; i++) {
                    double cx = w / 2.0 + (i - 1) * 30, cy = 92;
                    g.setColor(i < stars ? GOLD : new Color(205, 210, 220));
                    g.fill(star(cx, cy, 13));
                }
            }
            g.dispose();
        }
    }

    // ======================= Plateau de jeu =======================
    static class BoardPanel extends JPanel {
        Level level;
        int rx, ry, rdir;
        final Set<Integer> stars = new HashSet<>();
        boolean bumped;

        BoardPanel(Level level) {
            this.level = level;
            setPreferredSize(new Dimension(560, 380));
            setBackground(new Color(222, 240, 226));
            reset();
        }

        void reset() {
            stars.clear();
            bumped = false;
            for (int y = 0; y < level.rows(); y++)
                for (int x = 0; x < level.cols(); x++) {
                    char c = level.at(x, y);
                    if (c == 'S') { rx = x; ry = y; }
                    if (c == '*') stars.add(y * level.cols() + x);
                }
            rdir = level.startDir;
            repaint();
        }

        void turn(int delta) { rdir = (rdir + delta) % 4; repaint(); }

        /** Avance d'une case ; renvoie false si le robot se cogne. */
        boolean tryForward() {
            int nx = rx + DX[rdir], ny = ry + DY[rdir];
            if (nx < 0 || ny < 0 || nx >= level.cols() || ny >= level.rows() || level.at(nx, ny) == '#') {
                bumped = true;
                repaint();
                return false;
            }
            rx = nx; ry = ny;
            stars.remove(ry * level.cols() + rx);
            repaint();
            return true;
        }

        @Override protected void paintComponent(Graphics g0) {
            super.paintComponent(g0);
            Graphics2D g = (Graphics2D) g0.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int cols = level.cols(), rows = level.rows();
            int cell = Math.min((getWidth() - 20) / cols, (getHeight() - 20) / rows);
            int ox = (getWidth() - cell * cols) / 2, oy = (getHeight() - cell * rows) / 2;

            for (int y = 0; y < rows; y++) {
                for (int x = 0; x < cols; x++) {
                    int px = ox + x * cell, py = oy + y * cell;
                    char c = level.at(x, y);
                    if (c == '#') {
                        g.setColor(new Color(105, 85, 80));
                        g.fillRoundRect(px + 2, py + 2, cell - 4, cell - 4, 12, 12);
                        g.setColor(new Color(140, 115, 105));
                        g.fillRoundRect(px + 6, py + 6, cell - 12, (cell - 12) / 2 - 2, 8, 8);
                    } else {
                        g.setColor((x + y) % 2 == 0 ? new Color(200, 235, 200) : new Color(184, 224, 190));
                        g.fillRect(px, py, cell, cell);
                        if (c == 'F') drawFlag(g, px, py, cell);
                        if (stars.contains(y * cols + x)) {
                            g.setColor(GOLD);
                            g.fill(star(px + cell / 2.0, py + cell / 2.0, cell * 0.34));
                            g.setColor(new Color(200, 140, 0));
                            g.setStroke(new BasicStroke(2f));
                            g.draw(star(px + cell / 2.0, py + cell / 2.0, cell * 0.34));
                        }
                    }
                }
            }
            drawRobot(g, ox + rx * cell, oy + ry * cell, cell);
            g.dispose();
        }

        void drawFlag(Graphics2D g, int px, int py, int s) {
            g.setColor(DARK);
            g.setStroke(new BasicStroke(3f));
            g.drawLine(px + s * 3 / 10, py + s / 6, px + s * 3 / 10, py + s * 5 / 6);
            g.setColor(RED);
            Path2D.Double p = new Path2D.Double();
            p.moveTo(px + s * 0.3, py + s * 0.17);
            p.lineTo(px + s * 0.78, py + s * 0.36);
            p.lineTo(px + s * 0.3, py + s * 0.55);
            p.closePath();
            g.fill(p);
        }

        void drawRobot(Graphics2D g0, int px, int py, int s) {
            Graphics2D g = (Graphics2D) g0.create();
            g.translate(px + s / 2.0, py + s / 2.0);
            g.rotate(Math.toRadians(90.0 * rdir));
            double u = s / 100.0;
            g.scale(u, u);
            g.setColor(bumped ? RED : BLUE);
            g.fill(new RoundRectangle2D.Double(-32, -30, 64, 60, 20, 20));
            g.setColor(Color.WHITE);
            g.fill(new Ellipse2D.Double(-20, -18, 16, 16));
            g.fill(new Ellipse2D.Double(4, -18, 16, 16));
            g.setColor(DARK);
            g.fill(new Ellipse2D.Double(-15, -13, 7, 7));
            g.fill(new Ellipse2D.Double(9, -13, 7, 7));
            g.fill(new RoundRectangle2D.Double(-14, 8, 28, 6, 6, 6));
            g.setColor(GOLD);   // flèche = devant du robot
            Path2D.Double a = new Path2D.Double();
            a.moveTo(0, -48);
            a.lineTo(-14, -31);
            a.lineTo(14, -31);
            a.closePath();
            g.fill(a);
            g.dispose();
        }
    }

    // ======================= Écran de jeu =======================
    static class GamePanel extends JPanel {
        final CodeKids app;
        final int index;
        final Level level;
        final BoardPanel board;
        final JLabel message = new JLabel();
        final JLabel counter = new JLabel();
        final JLabel scopeLabel = new JLabel();
        final JPanel programPanel = new JPanel();
        final JScrollPane scroll;
        final List<Block> program = new ArrayList<>();
        final List<ColorButton> paletteButtons = new ArrayList<>();
        final ColorButton runBtn, resetBtn, clearBtn, hintBtn, exitLoopBtn;
        Repeat active = null;      // boucle dans laquelle on ajoute les blocs (null = programme principal)
        boolean running = false;
        javax.swing.Timer timer;

        GamePanel(CodeKids app, int index) {
            this.app = app;
            this.index = index;
            this.level = LEVELS[index];
            this.board = new BoardPanel(level);

            setLayout(new BorderLayout(12, 12));
            setBackground(BG);
            setBorder(new EmptyBorder(12, 14, 12, 14));

            // ----- En-tête -----
            JPanel top = new JPanel(new BorderLayout());
            top.setOpaque(false);
            JLabel title = new JLabel("Niveau " + (index + 1) + " : " + level.title);
            title.setFont(new Font("SansSerif", Font.BOLD, 26));
            title.setForeground(DARK);
            ColorButton menuBtn = new ColorButton("Menu", GRAY);
            menuBtn.addActionListener(e -> { stopTimer(); app.showMenu(); });
            top.add(title, BorderLayout.WEST);
            top.add(menuBtn, BorderLayout.EAST);
            add(top, BorderLayout.NORTH);

            // ----- Partie gauche : plateau + mission -----
            JPanel left = new JPanel(new BorderLayout(0, 10));
            left.setOpaque(false);
            board.setBorder(new LineBorder(DARK, 3, true));
            left.add(board, BorderLayout.CENTER);

            JPanel info = new JPanel(new BorderLayout(0, 6));
            info.setBackground(Color.WHITE);
            info.setBorder(new CompoundBorder(new LineBorder(new Color(200, 210, 230), 2, true),
                    new EmptyBorder(8, 12, 8, 12)));
            JLabel mission = new JLabel(html("<b>Mission :</b> " + level.mission));
            mission.setFont(new Font("SansSerif", Font.PLAIN, 15));
            mission.setForeground(DARK);
            message.setFont(new Font("SansSerif", Font.BOLD, 14));
            info.add(mission, BorderLayout.NORTH);
            info.add(message, BorderLayout.SOUTH);
            left.add(info, BorderLayout.SOUTH);
            add(left, BorderLayout.CENTER);

            // ----- Partie droite : blocs + programme -----
            JPanel right = new JPanel();
            right.setOpaque(false);
            right.setLayout(new BoxLayout(right, BoxLayout.Y_AXIS));
            right.setPreferredSize(new Dimension(350, 0));

            right.add(sectionLabel("Blocs disponibles"));
            right.add(Box.createVerticalStrut(6));
            JPanel palette = new JPanel(new GridLayout(0, 2, 8, 8));
            palette.setOpaque(false);
            palette.add(paletteButton("↑  Avancer", BLUE, () -> addBlock(new Move('F'))));
            palette.add(paletteButton("↺  Gauche", ORANGE, () -> addBlock(new Move('L'))));
            palette.add(paletteButton("↻  Droite", GREEN, () -> addBlock(new Move('R'))));
            if (level.repeatAllowed)
                palette.add(paletteButton("Répéter", PURPLE, () -> addBlock(new Repeat())));
            fix(palette);
            right.add(palette);
            right.add(Box.createVerticalStrut(12));

            JPanel progHeader = new JPanel(new BorderLayout());
            progHeader.setOpaque(false);
            progHeader.add(sectionLabel("Ton programme"), BorderLayout.WEST);
            counter.setFont(new Font("SansSerif", Font.BOLD, 14));
            counter.setForeground(GRAY);
            progHeader.add(counter, BorderLayout.EAST);
            fix(progHeader);
            right.add(progHeader);
            scopeLabel.setFont(new Font("SansSerif", Font.PLAIN, 12));
            scopeLabel.setForeground(GRAY);
            scopeLabel.setAlignmentX(Component.LEFT_ALIGNMENT);
            right.add(scopeLabel);
            right.add(Box.createVerticalStrut(4));

            programPanel.setLayout(new BoxLayout(programPanel, BoxLayout.Y_AXIS));
            programPanel.setOpaque(false);
            programPanel.setBorder(new EmptyBorder(6, 6, 6, 6));
            JPanel holder = new JPanel(new BorderLayout());
            holder.setBackground(Color.WHITE);
            holder.add(programPanel, BorderLayout.NORTH);
            selectOnClick(holder, null);
            selectOnClick(programPanel, null);
            scroll = new JScrollPane(holder, ScrollPaneConstants.VERTICAL_SCROLLBAR_AS_NEEDED,
                    ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
            scroll.getVerticalScrollBar().setUnitIncrement(16);
            scroll.setAlignmentX(Component.LEFT_ALIGNMENT);
            right.add(scroll);
            right.add(Box.createVerticalStrut(8));

            exitLoopBtn = new ColorButton("↩  Sortir de la boucle", PURPLE);
            exitLoopBtn.setFont(new Font("SansSerif", Font.BOLD, 14));
            exitLoopBtn.addActionListener(e -> {
                if (!running && active != null) { active = ownerOf(active); refreshProgram(); }
            });
            JPanel exitRow = new JPanel(new GridLayout(1, 1));
            exitRow.setOpaque(false);
            exitRow.add(exitLoopBtn);
            fix(exitRow);
            if (level.repeatAllowed) { right.add(exitRow); right.add(Box.createVerticalStrut(8)); }

            runBtn = new ColorButton("▶  LANCER", GREEN);
            runBtn.setFont(new Font("SansSerif", Font.BOLD, 20));
            runBtn.addActionListener(e -> run());
            JPanel runRow = new JPanel(new GridLayout(1, 1));
            runRow.setOpaque(false);
            runRow.add(runBtn);
            fix(runRow);
            right.add(runRow);
            right.add(Box.createVerticalStrut(8));

            resetBtn = new ColorButton("Recommencer", ORANGE);
            clearBtn = new ColorButton("Tout effacer", RED);
            hintBtn = new ColorButton("Indice", BLUE);
            for (ColorButton b : new ColorButton[]{resetBtn, clearBtn, hintBtn})
                b.setFont(new Font("SansSerif", Font.BOLD, 13));
            resetBtn.addActionListener(e -> {
                stopTimer(); setRunning(false); board.reset();
                setMessage("Le robot est revenu au départ.", DARK);
            });
            clearBtn.addActionListener(e -> {
                if (running) return;
                board.reset(); loadPreset();
                setMessage("Programme effacé.", DARK);
            });
            hintBtn.addActionListener(e -> setMessage("Indice : " + level.hint, new Color(30, 95, 190)));
            JPanel row = new JPanel(new GridLayout(1, 3, 6, 0));
            row.setOpaque(false);
            row.add(resetBtn); row.add(clearBtn); row.add(hintBtn);
            fix(row);
            right.add(row);
            add(right, BorderLayout.EAST);

            loadPreset();
            if (level.preset.isEmpty())
                setMessage("Clique sur les blocs pour construire ton programme, puis sur LANCER.", DARK);
            else
                setMessage("Ce programme a un bug ! Clique sur LANCER pour voir ce qui se passe.", ORANGE);
        }

        // ---------- Aides UI ----------
        static JLabel sectionLabel(String text) {
            JLabel l = new JLabel(text);
            l.setFont(new Font("SansSerif", Font.BOLD, 17));
            l.setForeground(DARK);
            l.setAlignmentX(Component.LEFT_ALIGNMENT);
            return l;
        }

        static void fix(JComponent c) {
            c.setAlignmentX(Component.LEFT_ALIGNMENT);
            c.setMaximumSize(new Dimension(Integer.MAX_VALUE, c.getPreferredSize().height));
        }

        ColorButton paletteButton(String text, Color color, Runnable action) {
            ColorButton b = new ColorButton(text, color);
            b.addActionListener(e -> action.run());
            paletteButtons.add(b);
            return b;
        }

        void setMessage(String text, Color color) {
            message.setForeground(color);
            message.setText(html(text));
        }

        void stopTimer() { if (timer != null) timer.stop(); }

        void setRunning(boolean r) {
            running = r;
            runBtn.setEnabled(!r);
            clearBtn.setEnabled(!r);
            for (ColorButton b : paletteButtons) b.setEnabled(!r);
            exitLoopBtn.setEnabled(!r && active != null);
        }

        void selectOnClick(JComponent c, Repeat target) {
            c.addMouseListener(new MouseAdapter() {
                @Override public void mousePressed(MouseEvent e) {
                    if (!running) { active = target; refreshProgram(); }
                }
            });
        }

        JButton deleteButton(Block b) {
            JButton x = new JButton("✕");
            x.setFont(new Font("SansSerif", Font.BOLD, 15));
            x.setForeground(Color.WHITE);
            x.setContentAreaFilled(false);
            x.setBorderPainted(false);
            x.setFocusPainted(false);
            x.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
            x.setToolTipText("Supprimer ce bloc");
            x.addActionListener(e -> { if (!running) removeBlock(b); });
            return x;
        }

        JButton smallButton(String text) {
            JButton b = new JButton(text);
            b.setFont(new Font("SansSerif", Font.BOLD, 14));
            b.setMargin(new Insets(0, 7, 0, 7));
            b.setFocusPainted(false);
            b.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
            return b;
        }

        // ---------- Gestion du programme ----------
        void loadPreset() {
            program.clear();
            active = null;
            for (char c : level.preset.toCharArray()) program.add(new Move(c));
            refreshProgram();
        }

        void addBlock(Block b) {
            if (running) return;
            if (countBlocks(program) >= level.maxBlocks) {
                setMessage("Tu as utilisé tous tes blocs ! Supprime-en un (✕) ou cherche un programme plus court.", RED);
                return;
            }
            (active == null ? program : active.body).add(b);
            if (b instanceof Repeat) active = (Repeat) b;
            refreshProgram();
        }

        void removeBlock(Block b) {
            removeFrom(program, b);
            if (active != null && !contains(program, active)) active = null;
            refreshProgram();
        }

        boolean removeFrom(List<Block> list, Block b) {
            if (list.remove(b)) return true;
            for (Block x : list)
                if (x instanceof Repeat && removeFrom(((Repeat) x).body, b)) return true;
            return false;
        }

        boolean contains(List<Block> list, Block target) {
            for (Block x : list) {
                if (x == target) return true;
                if (x instanceof Repeat && contains(((Repeat) x).body, target)) return true;
            }
            return false;
        }

        /** Boucle qui contient directement le bloc t (null = programme principal). */
        Repeat ownerOf(Block t) {
            if (program.contains(t)) return null;
            return ownerIn(program, t);
        }

        Repeat ownerIn(List<Block> list, Block t) {
            for (Block b : list) {
                if (b instanceof Repeat) {
                    Repeat r = (Repeat) b;
                    if (r.body.contains(t)) return r;
                    Repeat o = ownerIn(r.body, t);
                    if (o != null) return o;
                }
            }
            return null;
        }

        void refreshProgram() {
            programPanel.removeAll();
            if (program.isEmpty()) {
                JLabel empty = new JLabel(html("<i>Clique sur un bloc ci-dessus pour l'ajouter ici.</i>"));
                empty.setForeground(GRAY);
                empty.setAlignmentX(Component.LEFT_ALIGNMENT);
                programPanel.add(empty);
            }
            for (Block b : program) {
                programPanel.add(makeView(b, null));
                programPanel.add(Box.createVerticalStrut(5));
            }
            int used = countBlocks(program);
            counter.setText("Blocs : " + used + " / " + level.maxBlocks);
            scopeLabel.setText(active == null
                    ? "Les nouveaux blocs vont à la fin du programme."
                    : "Les nouveaux blocs vont dans la boucle au cadre jaune.");
            scroll.setBorder(new LineBorder(active == null ? GOLD : new Color(200, 210, 230),
                    active == null ? 3 : 2, true));
            exitLoopBtn.setEnabled(!running && active != null);
            programPanel.revalidate();
            programPanel.repaint();
        }

        JComponent makeView(Block b, Repeat owner) {
            if (b instanceof Move) {
                Move m = (Move) b;
                Color c;
                String t;
                switch (m.type) {
                    case 'F': c = BLUE;   t = "↑   Avancer"; break;
                    case 'L': c = ORANGE; t = "↺   Tourner à gauche"; break;
                    default:  c = GREEN;  t = "↻   Tourner à droite"; break;
                }
                BlockPanel p = new BlockPanel(c);
                p.setLayout(new BorderLayout());
                p.setBorder(new EmptyBorder(7, 12, 7, 6));
                JLabel l = new JLabel(t);
                l.setForeground(Color.WHITE);
                l.setFont(new Font("SansSerif", Font.BOLD, 15));
                p.add(l, BorderLayout.WEST);
                p.add(deleteButton(b), BorderLayout.EAST);
                selectOnClick(p, owner);
                fix(p);
                return p;
            }

            Repeat r = (Repeat) b;
            BlockPanel p = new BlockPanel(PURPLE);
            p.setLayout(new BorderLayout(0, 4));
            p.setBorder(new EmptyBorder(6, 8, 8, 8));

            JPanel header = new JPanel(new BorderLayout());
            header.setOpaque(false);
            JPanel hl = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 0));
            hl.setOpaque(false);
            JLabel rl = new JLabel("Répéter");
            JLabel cnt = new JLabel(String.valueOf(r.count));
            JLabel fois = new JLabel("fois");
            for (JLabel l : new JLabel[]{rl, cnt, fois}) {
                l.setForeground(Color.WHITE);
                l.setFont(new Font("SansSerif", Font.BOLD, 15));
            }
            cnt.setFont(new Font("SansSerif", Font.BOLD, 18));
            JButton minus = smallButton("−");
            JButton plus = smallButton("+");
            minus.addActionListener(e -> { if (!running && r.count > 1) { r.count--; refreshProgram(); } });
            plus.addActionListener(e -> { if (!running && r.count < 9) { r.count++; refreshProgram(); } });
            hl.add(rl); hl.add(minus); hl.add(cnt); hl.add(plus); hl.add(fois);
            header.add(hl, BorderLayout.WEST);
            header.add(deleteButton(r), BorderLayout.EAST);
            selectOnClick(header, r);
            selectOnClick(hl, r);

            boolean isActive = (active == r);
            JPanel body = new JPanel();
            body.setLayout(new BoxLayout(body, BoxLayout.Y_AXIS));
            body.setBackground(new Color(222, 205, 252));
            body.setBorder(new CompoundBorder(
                    new LineBorder(isActive ? GOLD : new Color(110, 60, 190), isActive ? 3 : 1, true),
                    new EmptyBorder(6, 8, 6, 8)));
            if (r.body.isEmpty()) {
                JLabel ph = new JLabel("Ajoute des blocs ici");
                ph.setForeground(new Color(100, 70, 160));
                ph.setFont(new Font("SansSerif", Font.ITALIC, 13));
                ph.setAlignmentX(Component.LEFT_ALIGNMENT);
                body.add(ph);
            }
            for (Block child : r.body) {
                body.add(makeView(child, r));
                body.add(Box.createVerticalStrut(4));
            }
            selectOnClick(body, r);
            selectOnClick(p, r);

            p.add(header, BorderLayout.NORTH);
            p.add(body, BorderLayout.CENTER);
            fix(p);
            return p;
        }

        // ---------- Exécution ----------
        void flatten(List<Block> list, List<Character> out) {
            for (Block b : list) {
                if (out.size() >= MAX_STEPS) return;
                if (b instanceof Move) {
                    out.add(((Move) b).type);
                } else {
                    Repeat r = (Repeat) b;
                    for (int i = 0; i < r.count; i++) flatten(r.body, out);
                }
            }
        }

        void run() {
            if (running) return;
            board.reset();
            List<Character> actions = new ArrayList<>();
            flatten(program, actions);
            if (actions.isEmpty()) {
                setMessage("Ton programme est vide ! Ajoute des blocs.", RED);
                return;
            }
            setRunning(true);
            setMessage("Le robot exécute ton programme...", DARK);
            final int[] i = {0};
            timer = new javax.swing.Timer(380, null);
            timer.addActionListener(e -> {
                if (i[0] >= actions.size()) {
                    timer.stop();
                    finish();
                    return;
                }
                char a = actions.get(i[0]++);
                boolean ok = true;
                if (a == 'F') ok = board.tryForward();
                else board.turn(a == 'L' ? 3 : 1);
                if (!ok) {
                    timer.stop();
                    setRunning(false);
                    setMessage("Aïe ! Le robot s'est cogné contre un mur. Corrige ton programme et réessaie !", RED);
                }
            });
            timer.start();
        }

        void finish() {
            setRunning(false);
            boolean atFlag = level.at(board.rx, board.ry) == 'F';
            boolean allStars = board.stars.isEmpty();
            if (atFlag && allStars) success();
            else if (!atFlag && !allStars)
                setMessage("Le robot n'est pas sur le drapeau et il reste des étoiles. Réessaie !", RED);
            else if (!atFlag)
                setMessage("Le robot n'a pas atteint le drapeau. Il manque peut-être un bloc !", RED);
            else
                setMessage("Tu as oublié des étoiles ! Passe sur toutes les étoiles avant le drapeau.", RED);
        }

        void success() {
            int used = countBlocks(program);
            int rating = used <= level.par ? 3 : used <= level.par + 2 ? 2 : 1;
            if (rating > app.stars[index]) app.stars[index] = rating;
            app.saveProgress();
            setMessage("Bravo, niveau réussi !", GREEN);

            String stars = "★".repeat(rating) + "☆".repeat(3 - rating);
            String text = "Bravo ! Tu as réussi avec " + used + " bloc" + (used > 1 ? "s" : "") + ".\n\n"
                    + stars + "\n\n"
                    + (rating < 3 ? "Peux-tu y arriver avec " + level.par + " blocs ?" : "Programme parfait !");
            boolean last = index == LEVELS.length - 1;
            String[] options = last ? new String[]{"Voir mon score", "Rejouer"}
                                    : new String[]{"Niveau suivant", "Rejouer ce niveau", "Menu"};
            int choice = JOptionPane.showOptionDialog(this, text, "Niveau réussi !",
                    JOptionPane.DEFAULT_OPTION, JOptionPane.INFORMATION_MESSAGE, null, options, options[0]);
            if (last) {
                if (choice == 0) {
                    JOptionPane.showMessageDialog(this,
                            "Félicitations, tu as terminé tous les niveaux !\n"
                            + "Tu es un vrai programmeur !\n\n"
                            + "Étoiles : " + app.totalStars() + " / " + (3 * LEVELS.length),
                            "Champion du code", JOptionPane.INFORMATION_MESSAGE);
                    app.showMenu();
                } else {
                    board.reset();
                }
            } else {
                if (choice == 0) app.startLevel(index + 1);
                else if (choice == 2) app.showMenu();
                else board.reset();
            }
        }
    }

    // ======================= Fenêtre principale =======================
    final int[] stars = new int[LEVELS.length];
    final CardLayout cards = new CardLayout();
    final JPanel cardsPanel = new JPanel(cards);
    JPanel menuPanel, gamePanel;

    CodeKids() {
        super("CodeKids - Apprends à coder avec le robot !");
        loadProgress();
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setContentPane(cardsPanel);
        setSize(1020, 720);
        setMinimumSize(new Dimension(940, 660));
        setLocationRelativeTo(null);
        showMenu();
    }

    int totalStars() {
        int t = 0;
        for (int s : stars) t += s;
        return t;
    }

    boolean unlocked(int i) { return i == 0 || stars[i - 1] > 0; }

    void showMenu() {
        if (menuPanel != null) cardsPanel.remove(menuPanel);
        menuPanel = buildMenu();
        cardsPanel.add(menuPanel, "menu");
        cards.show(cardsPanel, "menu");
        cardsPanel.revalidate();
        cardsPanel.repaint();
    }

    void startLevel(int i) {
        if (gamePanel != null) cardsPanel.remove(gamePanel);
        gamePanel = new GamePanel(this, i);
        cardsPanel.add(gamePanel, "game");
        cards.show(cardsPanel, "game");
        cardsPanel.revalidate();
        cardsPanel.repaint();
    }

    JPanel buildMenu() {
        JPanel p = new JPanel(new BorderLayout(0, 18));
        p.setBackground(BG);
        p.setBorder(new EmptyBorder(24, 30, 24, 30));

        JPanel head = new JPanel();
        head.setOpaque(false);
        head.setLayout(new BoxLayout(head, BoxLayout.Y_AXIS));
        JLabel t = new JLabel("CodeKids");
        t.setFont(new Font("SansSerif", Font.BOLD, 54));
        t.setForeground(BLUE);
        t.setAlignmentX(Component.CENTER_ALIGNMENT);
        JLabel s = new JLabel("Apprends à coder en guidant le robot jusqu'au drapeau !");
        s.setFont(new Font("SansSerif", Font.PLAIN, 20));
        s.setForeground(DARK);
        s.setAlignmentX(Component.CENTER_ALIGNMENT);
        JLabel s2 = new JLabel("Séquences, virages, boucles, boucles imbriquées et chasse aux bugs");
        s2.setFont(new Font("SansSerif", Font.ITALIC, 14));
        s2.setForeground(GRAY);
        s2.setAlignmentX(Component.CENTER_ALIGNMENT);
        head.add(t); head.add(s); head.add(Box.createVerticalStrut(4)); head.add(s2);
        p.add(head, BorderLayout.NORTH);

        JPanel grid = new JPanel(new GridLayout(2, 5, 14, 14));
        grid.setOpaque(false);
        for (int i = 0; i < LEVELS.length; i++) {
            final int idx = i;
            LevelCard card = new LevelCard(i + 1, LEVELS[i].title, stars[i], !unlocked(i));
            card.addActionListener(e -> startLevel(idx));
            grid.add(card);
        }
        JPanel gridWrap = new JPanel(new GridBagLayout());
        gridWrap.setOpaque(false);
        gridWrap.add(grid, new GridBagConstraints());
        p.add(gridWrap, BorderLayout.CENTER);

        int done = 0;
        for (int v : stars) if (v > 0) done++;
        JProgressBar bar = new JProgressBar(0, LEVELS.length);
        bar.setValue(done);
        bar.setStringPainted(true);
        bar.setString(done + " / " + LEVELS.length + " niveaux   -   "
                + totalStars() + " / " + (3 * LEVELS.length) + " étoiles");
        bar.setForeground(GREEN);
        bar.setFont(new Font("SansSerif", Font.BOLD, 14));
        bar.setPreferredSize(new Dimension(0, 30));

        int next = LEVELS.length - 1;
        for (int i = 0; i < LEVELS.length; i++) if (stars[i] == 0) { next = i; break; }
        final int nextLevel = next;
        ColorButton play = new ColorButton(done == 0 ? "Jouer" : "Continuer (niveau " + (nextLevel + 1) + ")", GREEN);
        play.setFont(new Font("SansSerif", Font.BOLD, 20));
        play.addActionListener(e -> startLevel(nextLevel));
        ColorButton reset = new ColorButton("Réinitialiser la progression", GRAY);
        reset.setFont(new Font("SansSerif", Font.BOLD, 13));
        reset.addActionListener(e -> {
            int c = JOptionPane.showConfirmDialog(this, "Effacer toute la progression ?",
                    "Réinitialiser", JOptionPane.YES_NO_OPTION);
            if (c == JOptionPane.YES_OPTION) {
                java.util.Arrays.fill(stars, 0);
                saveProgress();
                showMenu();
            }
        });
        JPanel btns = new JPanel(new FlowLayout(FlowLayout.CENTER, 16, 0));
        btns.setOpaque(false);
        btns.add(play);
        btns.add(reset);

        JPanel bottom = new JPanel(new BorderLayout(0, 14));
        bottom.setOpaque(false);
        bottom.add(bar, BorderLayout.NORTH);
        bottom.add(btns, BorderLayout.SOUTH);
        p.add(bottom, BorderLayout.SOUTH);
        return p;
    }

    // ======================= Sauvegarde =======================
    void loadProgress() {
        try {
            if (Files.exists(SAVE_FILE)) {
                String[] parts = new String(Files.readAllBytes(SAVE_FILE), StandardCharsets.UTF_8).trim().split(",");
                for (int i = 0; i < Math.min(parts.length, stars.length); i++)
                    stars[i] = Math.max(0, Math.min(3, Integer.parseInt(parts[i].trim())));
            }
        } catch (Exception ignored) { }
    }

    void saveProgress() {
        try {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < stars.length; i++) sb.append(i == 0 ? "" : ",").append(stars[i]);
            Files.write(SAVE_FILE, sb.toString().getBytes(StandardCharsets.UTF_8));
        } catch (IOException ignored) { }
    }

    public static void main(String[] args) {
        try {
            UIManager.setLookAndFeel(UIManager.getCrossPlatformLookAndFeelClassName());
        } catch (Exception ignored) { }
        SwingUtilities.invokeLater(() -> new CodeKids().setVisible(true));
    }
}
