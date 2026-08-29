---
title: "Tic-Tac-Toe Meets Math: Avoiding Hard-Coded Win Conditions"
description: "How a numeric board representation turns Tic-Tac-Toe win detection into a small lesson in sums, indexes, and predicate logic."
---

# Tic-Tac-Toe Meets Math: Avoiding Hard-Coded Win Conditions

Tic-Tac-Toe is one of the first games many of us build while learning to program. The rules are familiar, the board is small, and there are only eight ways to win: three rows, three columns, and two diagonals.

That makes it tempting to list every winning combination in the code. For a 3×3 game, that is perfectly reasonable—and may even be the simplest production solution.

But I wanted to solve a slightly different problem: could the program recognize a win from the structure of the board instead of being told every winning arrangement?

That question turned a small JavaScript project into an unexpected exercise in algebra, summation, matrix-style indexing, and predicate logic. More importantly, it demonstrated a lesson that applies far beyond Tic-Tac-Toe: choosing the right representation can make the algorithm almost fall out of the data.

## Give Each State a Number

The board begins as a two-dimensional array:

```js
const board = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0]
];
```

Instead of storing `"X"` and `"O"`, I represent each possible state numerically:

```text
X     =  1
O     = -1
Empty =  0
```

This one decision does most of the algorithmic work.

A row filled by X adds up to `3`:

```text
1 + 1 + 1 = 3
```

A row filled by O adds up to `-3`:

```text
-1 + -1 + -1 = -3
```

Every incomplete or mixed row produces a value between those two extremes. For a board with width \(n\), a line is complete when:

$$
\left|\text{line sum}\right| = n
$$

The absolute value tells us whether the line is complete; the sign tells us who won. One test now works for both players.

## Rows Are Just Summations

To check for a horizontal win, add the values in each row:

```js
function checkHorizontalWin(board) {
  for (const row of board) {
    const total = row.reduce((sum, cell) => sum + cell, 0);

    if (Math.abs(total) === row.length) {
      return total > 0 ? "X wins!" : "O wins!";
    }
  }

  return false;
}
```

Written mathematically, the same operation is:

$$
\left|\sum_{j=0}^{n-1} B_{r,j}\right| = n
$$

Here, \(B\) is the board, \(r\) is the row being examined, and \(j\) moves across its columns.

My first version checked specifically for totals of `3` and `-3`. Once I recognized the rule the code was expressing, I could replace those magic numbers with the row length. The implementation no longer worked merely because Tic-Tac-Toe happens to use rows of three—it matched the more general idea.

## Columns Are the Same Idea in Another Direction

Vertical detection does not require a new concept. Instead of fixing the row and changing the column, we fix the column and move through the rows:

```js
function checkVerticalWin(board) {
  for (let column = 0; column < board[0].length; column++) {
    let total = 0;

    for (let row = 0; row < board.length; row++) {
      total += board[row][column];
    }

    if (Math.abs(total) === board.length) {
      return total > 0 ? "X wins!" : "O wins!";
    }
  }

  return false;
}
```

Its mathematical form is nearly identical:

$$
\left|\sum_{i=0}^{n-1} B_{i,c}\right| = n
$$

Rows and columns are not separate collections of special cases. They are the same property measured along different dimensions.

That reframes the programming problem. Instead of asking, “Which combinations do I need to check?” we can ask, “What property does every winning line share?”

The second question tends to produce the more general solution.

## Diagonals Live in Their Indexes

Rows and columns are straightforward because one index remains fixed. Diagonals become easy once we identify the relationship between their two indexes.

On the diagonal running from the top-left to the bottom-right, the row and column indexes are equal:

$$
i = j
$$

For a 3×3 board, those coordinates are:

$$
(0,0),\ (1,1),\ (2,2)
$$

On the opposite diagonal, the indexes add up to one less than the board width:

$$
i + j = n - 1
$$

Its coordinates are:

$$
(0,2),\ (1,1),\ (2,0)
$$

That gives us a compact implementation:

```js
function checkDiagonalWin(board) {
  let leftToRight = 0;
  let rightToLeft = 0;

  for (let i = 0; i < board.length; i++) {
    leftToRight += board[i][i];
    rightToLeft += board[i][board.length - 1 - i];
  }

  if (Math.abs(leftToRight) === board.length) {
    return leftToRight > 0 ? "X wins!" : "O wins!";
  }

  if (Math.abs(rightToLeft) === board.length) {
    return rightToLeft > 0 ? "X wins!" : "O wins!";
  }

  return false;
}
```

The two checks correspond to:

$$
\left|\sum_{i=0}^{n-1} B_{i,i}\right| = n
$$

and:

$$
\left|\sum_{i=0}^{n-1} B_{i,n-1-i}\right| = n
$$

I did not begin with those equations. I began by looking at the indexes and noticing their patterns. The notation came afterward and gave a name to what the code was already doing.

## A Draw Is a Logic Problem

Detecting a full board uses a different kind of mathematics. There is no useful total to calculate; we only need to know whether an empty cell remains.

Because empty cells are represented by zero, the board is full when:

$$
\forall i,j,\ B_{i,j} \neq 0
$$

In plain English: for every position on the board, its value is not zero.

The implementation can search for the inverse condition:

```js
function isBoardFull(board) {
  for (const row of board) {
    for (const cell of row) {
      if (cell === 0) return false;
    }
  }

  return true;
}
```

That early return asks whether:

$$
\exists i,j \text{ such that } B_{i,j} = 0
$$

If even one empty position exists, the board is not full. If the search finishes without finding one—and no player has won—the result is a draw.

The code looks like two loops and an `if` statement. Its mathematical description is predicate logic.

## The Math Was Already There

What surprised me most was how little this felt like “doing math.” I was not sitting down with a list of mathematical techniques to apply. I was asking ordinary programming questions:

- How can one algorithm work for both X and O?
- What do all winning lines have in common?
- Which cells belong to a diagonal?
- How can I tell whether any empty squares remain?
- How do I express the rules without listing every possible arrangement?

Those practical questions naturally led to signed numbers, absolute values, summations, coordinate relationships, and universal and existential conditions.

This loop:

```js
for (let i = 0; i < board.length; i++) {
  total += board[i][column];
}
```

is a summation:

$$
\sum_{i=0}^{n-1} B_{i,c}
$$

And this expression:

```js
i + j === board.length - 1
```

is not an arbitrary condition. It is the equation describing every coordinate on the board’s opposite diagonal.

The programming problem gave the mathematics something concrete to describe.

## A Brief Note on the Interface

Although the game logic was the main experiment, I also built the interface mobile-first. The default layout stacks the board and controls vertically:

```css
main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
}
```

At wider screen sizes, a media query moves them side by side:

```css
@media screen and (min-width: 800px) {
  main {
    flex-direction: row;
  }
}
```

The page also includes the responsive viewport declaration, appropriately sized touch targets, and a `light-dark()` gradient that adapts to the user’s preferred color scheme. None of that CSS is especially complicated. That is the point: the narrow-screen experience is the default, and additional space progressively enhances the presentation.

## The Broader Lesson

Hard-coding all eight Tic-Tac-Toe wins would have worked. Avoiding that approach was valuable because it forced me to find the underlying properties of a win.

The entire model can be summarized in a few rules:

$$
X = 1,\qquad O = -1,\qquad \text{Empty} = 0
$$

Winning lines satisfy:

$$
|\text{line sum}| = n
$$

Diagonal cells satisfy either:

$$
i = j
$$

or:

$$
i + j = n - 1
$$

And a full board satisfies:

$$
\forall i,j,\ B_{i,j} \neq 0
$$

The game is small, but the lesson transfers well. A collection of special cases can often be replaced by a property shared by every valid case. A thoughtful data representation can simplify the algorithm that operates on it. And code made of loops, indexes, and conditionals may already be expressing mathematical ideas—even when it looks nothing like classroom math.

I did not add mathematics to the program afterward. The mathematics was there all along.
