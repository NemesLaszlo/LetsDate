# Diagrams

Each diagram is a `.drawio` file, which you change, and a `.png` with the same name, which the pages show. Open the `.drawio` file with
[draw.io](https://www.drawio.com), then make the pictures again:

```
./export.ps1        PowerShell
./export.sh         Linux, macOS, Git Bash
```

Both look for the draw.io desktop program in the usual places. If it is somewhere else, name it with `-DrawIo <path>` or `--drawio <path>`. Commit
both files.

## One style for all of them

- One diagram shows one thing. If it needs a legend, it shows too much.
- Gray and white, and orange for the one step or part that the diagram is about, the place where something is decided. No other colors.
- About 860 wide and never more than 900, so the text is still readable on a GitHub page. Leave at least 20 between boxes, and more around arrows
  with a text.
- Lines run straight or turn at a right angle, and they do not cross. A dashed arrow is an answer. A dashed box is something outside the application.
- White background, also in the picture. GitHub shows it on a dark page too.
- Short texts in plain words, sentence case. The first line of a box is bold.

| | Fill | Line | Text |
|---|---|---|---|
| Step, state or table | `#ffffff` | `#9ca3af`, 1 | `#1f2937`, 14 |
| Actor, starting point or helper | `#f3f4f6` | `#9ca3af`, 1 | `#1f2937`, 14 |
| Outside the application | `#ffffff` | `#9ca3af`, 1, dashed | `#1f2937`, 14 |
| What the diagram is about | `#fef3ee` | `#e95420`, 1.5 | `#1f2937`, 14 |
| Frame around a group | none | `#d1d5db`, 1 | |
| Arrow | | `#6b7280`, 1.25; orange `#e95420`, 1.75 | `#1f2937`, 13, on white |
| Line below an actor in a sequence | | `#d1d5db`, 1, dashed | |
| Note | | | `#4b5563`, 13 |

The font is Helvetica everywhere, and corners have a radius of 6. To use the style in draw.io, select a shape, press Ctrl+E and paste one of these:

```
box      rounded=1;absoluteArcSize=1;arcSize=12;html=1;whiteSpace=wrap;fontFamily=Helvetica;fontSize=14;fontColor=#1f2937;fillColor=#ffffff;strokeColor=#9ca3af;strokeWidth=1;
accent   rounded=1;absoluteArcSize=1;arcSize=12;html=1;whiteSpace=wrap;fontFamily=Helvetica;fontSize=14;fontColor=#1f2937;fillColor=#fef3ee;strokeColor=#e95420;strokeWidth=1.5;
arrow    html=1;rounded=1;edgeStyle=orthogonalEdgeStyle;endArrow=block;endFill=1;endSize=5;fontFamily=Helvetica;fontSize=13;fontColor=#1f2937;strokeColor=#6b7280;strokeWidth=1.25;labelBackgroundColor=#ffffff;
```
