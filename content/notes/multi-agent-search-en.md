---
title: "Multi-agent Search — a COMP3270 coursework"
tags: [AI, CS]
lang: en
translationKey: multi-agent-search
draft: false
---

## Function Call Diagram

![From team creation to action execution by the engine. Indentation shows the main function calls. The return arrow leads back to the caller.](capture-calls-en.svg)

## 1. Rules and Objective

Players 0 and 2 are on the red team, and players 1 and 3 are on the blue team. All four take turns in numerical order, moving one square or staying still. A game lasts at most 300 moves across all players. Each decision has a time limit of 0.5 seconds.

On their own side of the board, players can capture an invader on the same square. Once across the midline, they can pick up food. If captured, they return to their starting position and lose all the food they are carrying. **Food counts as banked only when the player crosses back onto their own side.** The team that has banked more food at the end wins.

$$
P=3W+D
$$

**Variables** P is the total number of match points, W is the number of wins, and D is the number of draws.

**Logic** A win earns 3 points, a draw earns 1, and a loss earns 0. Turning a draw into a win gains 2 points. Turning a draw into a loss costs 1 point. When comparing strategies, count both how many draws become wins and how many become losses.

## 2. From the Map to the Search Tree

Red 0 can pick up another food dot by moving east or get closer to an exit by moving north. Comparing the lengths of the two routes is insufficient. Before Red 0 moves again, Blue 1, Red 2, and Blue 3 can all change the state. Each level of the search tree therefore simulates a single action by one player.

### Map and Observations

- `createTeam` creates two `Runner` agents that use the same algorithm. On the first call to `chooseAction`, `_Arena` assigns an ID to each walkable square, records exits, starting positions, and legal moves, then runs BFS from each square to cache the shortest distances between squares.
- A player always knows their teammate’s position but can see only opponents within a Manhattan distance of 5. Manhattan distance determines visibility. BFS distance measures the actual length of a route.
- `_Arena.move` simulates one action. It handles movement, food pickup or deposit, and capture on the same square, in that order. It returns the new state, the amount of food banked, and the number of captures on that move.

### State Encoding

$$
z_i=x_i+Nc_i
$$

**Variables** i is the player ID, xᵢ is the square ID starting at 0, N is the number of walkable squares, cᵢ is the number of food dots carried, and zᵢ is the encoded value.

**Logic** A single integer stores both position and food carried. With 100 squares, 217 means the player is on square 17 carrying two dots. An unknown position is encoded as negative one. A bitset stores the remaining food, with one bit per square.

### Search Horizon

$$
H=\min(8,r)
$$

**Variables** r is the number of moves remaining across all players, including the current move. H is the number of moves the search looks ahead.

**Logic** The search looks ahead at most eight moves, or only the remaining moves near the end of the game. When all four players are visible, each moves twice. `_tactical_action` first lays out the turn order and then skips opponents who are currently hidden. This reduces branching but prevents the search from anticipating a defender approaching from outside the field of view.

## 3. Evaluation Function

The search splits the value of a path into two parts. It scores deposits and captures as they occur. At the depth limit, `estimate` evaluates the food players still carry and the risks they face. This handout measures value from the perspective of the team making the decision. Internally, the code uses red minus blue, so Red maximizes and Blue minimizes. From their own team’s perspective, both teammates maximize.

### Immediate Reward

$$
R(s,a)=12b+3k\,\mathbf{1}_{r>H}
$$

**Variables** s is the state before the move, a is the action, and R is the reward for that move. The quantities b and k are the differences in food banked and captures made on this move, respectively, each calculated as our team’s count minus the opponent’s. The indicator is 1 when the remaining move count r exceeds the search horizon H and 0 otherwise.

**Logic** Banking food changes the score directly. Capturing an opponent can prevent them from returning home. A short search gives captures an extra reward to account for consequences beyond its horizon. When the search reaches the end of the game, it drops the capture bonus and counts only deposits. The weights 12 and 3 are hand-set. Banking one dot gives the same immediate reward as four ordinary captures.

### Turn Order on the Way Home

An exit is the last square before crossing the midline. After reaching it, the player still needs one more move to get home.

Suppose the carrier is two moves from an exit and the defender is three moves away. If the carrier moves first, they can cross before the defender arrives. If the defender moves first, they can step onto the exit and capture the carrier just after the carrier reaches it.

$$
p_i(g)=\min_{j\in B_i}\big[d_j(g)-d_i(g)-I_{ji}\big]
$$

**Variables** i is the carrier, g is an exit, Bᵢ is the set of known opponents, and j is one of them. The shortest distances to that exit are dᵢ(g) for the carrier and dⱼ(g) for the opponent. Iⱼᵢ is 1 if j moves before i from the current state and 0 otherwise. The lead pᵢ(g) measures how many moves the carrier is ahead of the opponent best placed to intercept them.

**Logic** Subtract the carrier’s distance from the opponent’s distance. Subtract one more move if the opponent goes first. Take the minimum because either opponent can intercept. A positive result suggests the carrier can get through. Zero or a negative result indicates a possible block. The code initializes the minimum to 10, so it treats the exit as passable when there are no known opponents.

### From a Single Exit to the Total Value of Carried Food

$$
u_i(g)=\begin{cases}8-0.55d_i(g)&p_i(g)>0\\1.2-0.55d_i(g)&p_i(g)\le 0\end{cases}
$$

**Variables** Lowercase uᵢ(g) estimates the value of each dot carried by player i if they use exit g. The distance to the exit is dᵢ(g), and pᵢ(g) is the lead in moves after accounting for turn order.

**Logic** Start at 8 points if the carrier is expected to get through or 1.2 points if they may be intercepted. Deduct 0.55 points for each move to the exit. A more distant exit with a clear path can be worth more.

$$
U_i=\max\left(0.25,\max_{g\in G_i}u_i(g)\right)
$$

**Variables** Gᵢ contains all the exits player i can use to return home. Uppercase Uᵢ is the final value per dot after comparing the estimates uᵢ(g) for all routes.

**Logic** Only one route needs to work, so take the highest estimate. A floor of 0.25 preserves a small value for food that is difficult to bank at the moment.

| Exit | Distance | Interception risk | Value per dot |
|---|---:|---|---:|
| North | 2 moves | May be blocked | 0.1 |
| East | 4 moves | Expected to get through | 5.8 |

With both routes available, the east exit gives the higher value of 5.8 points. Two dots are worth 11.6 points in total. With only the north exit available, the floor applies and two dots are worth 0.5 points.

### Two Teammates Approaching the Same Food Dot

`food_choices` finds the nearest and second-nearest food dots. If both teammates have the same nearest target, the first to arrive takes it and the other has to switch targets. The code evaluates players in order of ID and adjusts only the distance for the player evaluated second.

$$
D_i=d_1+\min(3,d_2-d_1)
$$

**Variables** d₁ and d₂ are the distances from the same player i to the nearest and second-nearest food dots, respectively. Dᵢ is the distance used for scoring.

**Logic** The difference between the two distances measures the extra moves needed to switch targets. Since the teammate may not reach the food first, the adjustment is capped at three moves. If the nearest dot is two moves away and the next is nine moves away, the scoring distance is five moves. Use the nearest distance directly when the targets differ and skip this term when no food is available.

### Score and Time

$$
\ell=\max\left(0,\frac{150-r}{150}\right)
$$

**Variables** r is the number of moves remaining across all players. ℓ is the fraction of the second half of the game that has elapsed.

**Logic** For the first 150 moves, the value stays at 0. It then gradually approaches 1. With 75 moves left, it is 0.5.

$$
(\alpha,\beta)=\begin{cases}(0.10,5)&m>0\\(0.20+0.35\ell,4-\ell)&m=0\\(0.55+0.25\ell,3-\ell)&m<0\end{cases}
$$

**Variables** m is the amount of food our team has banked minus the amount the opposing team has banked. ℓ is the fraction of the second half that has elapsed. α is the penalty for each extra move away from food, and β is the penalty for exposure to a nearby defender.

**Logic** `risk_weights` gives greater priority to avoiding risk when the team is ahead. When the team is tied or behind, getting closer to food becomes more rewarding and exposure less costly as the game nears its end. For example, with 75 moves left and the score tied, moving one step closer to food gains 0.375 points, while moving next to a defender costs 3.5 points.

| Player | Distance penalty | Exposure penalty |
|---|---:|---:|
| Our team, empty-handed | Dynamic α | Dynamic β |
| Our team, carrying food | 0.20 | Dynamic β |
| Opponent | 0.20 | 4 |

Each search uses the score and time remaining at its start. The two teams switch perspectives when simulating an opponent’s choice of action.

### Heuristic Evaluation Function

$$
h(s)=\sum_{i\in A}\sigma_i\big(c_iU_i-\alpha_iD_i-\beta_iE_i\big)
$$

**Variables** h(s) is the static value that `estimate()` assigns to state s. A is the set of players included in the evaluation. For each player i, σᵢ is positive one for our team and negative one for the opposing team. cᵢ is the amount of food carried, Uᵢ is the estimated return value per dot, and Dᵢ is the distance to food. Eᵢ is 1 if the player has crossed into enemy territory and is at most one move from a known opposing defender, and 0 otherwise. αᵢ and βᵢ are the corresponding weights from the table above.

**Logic** For each player, subtract the distance and exposure penalties from the value of the food carried. Then subtract the opposing team’s total from our team’s total. Since the evaluation includes the food opponents carry, blocking their exits or forcing them to lose food can improve our team’s position.

## 4. Teammate MAX and Softmax Expectimax

Both teammates share one search tree. Each expands all legal actions and chooses the continuation that gives the team the best outcome. Only opponent nodes take a probability-weighted expectation.

When all four players are visible, the eight-move search before Red 0 acts looks like this.

| Player | Red 0 | Blue 1 | Red 2 | Blue 3 | Red 0 | Blue 1 | Red 2 | Blue 3 |
|---|---|---|---|---|---|---|---|---|
| Value returned | MAX | Expectation | MAX | Expectation | MAX | Expectation | MAX | Expectation |

When Red 2 first gets a turn, six of the original eight moves remain, including the move Red 2 is about to make. This is the **8+6** setup in the experiments. Within this tree, Red 2 uses the information available to Red 0. When Red 2’s actual turn arrives, it runs a new search based on its own observation.

### Action Values and State Values

$$
Q_d(s,a)=R(s,a)+V_{d-1}(s')
$$

**Variables** d is the number of action levels left to expand, s is the current state, a is a candidate action, and s′ is the state after `move()` simulates that action. R is the immediate reward, V is the value of continuing the search from the next state, and Q is the total value of choosing the action.

**Logic** Simulating one move consumes one level of depth. Adding the reward for the current action to the value of the remaining moves gives the total for this branch. After hidden opponents are skipped, the initial d equals the length of the action sequence actually searched.

$$
V_d(s)=\begin{cases}0 & \text{game over}\\h(s) & d=0\text{ and game in progress}\\\max_{a\in L(s)} Q_d(s,a) & \text{self or teammate to move}\\\sum_{a\in L(s)}\pi_i(a\mid s)Q_d(s,a) & \text{opponent to move}\end{cases}
$$

**Variables** V is the state value returned recursively by `solve()`, d is the remaining depth, and h is the static evaluation from `estimate()`. L(s) is the set of legal actions for the current player. Q is the total value of each action’s branch, and πᵢ gives the action probabilities for opponent i in this state.

**Logic** Check for a terminal state before checking depth. At a terminal state, deposit rewards have already been accumulated along the path, so the continuation value is zero. If the search runs out of depth while the game is still in progress, h estimates the remaining value. Other nodes return either the maximum or a weighted average, depending on whose turn it is.

### Opponent Action Probabilities

`opponent_distribution()` first simulates the state as the opponent sees it. It hides known enemies more than five squares from that opponent. It cannot recover information visible only to the opponent.

$$
q_i(s,a)=R_i(s_i,a)+h_i(s_i')
$$

**Variables** Lowercase q is opponent i’s one-step score for action a. The states sᵢ and sᵢ′ represent the position before and after the action from the opponent’s perspective. Rᵢ is the opponent’s immediate reward, and hᵢ is the static evaluation based on the opponent’s field of view, score-dependent preferences, and scoring perspective.

**Logic** The model simulates just one move. A higher score means a better action for the opponent. If the action ends the game, the static evaluation is omitted. Lowercase q determines only the probabilities. Uppercase Q is the branch value computed recursively from our team’s perspective.

$$
\pi_i(a\mid s)=\frac{\exp((q_i(s,a)-q_{\max})/T)}{\sum_{b\in L(s)}\exp((q_i(s,b)-q_{\max})/T)}
$$

**Variables** πᵢ is the estimated probability that opponent i chooses action a in state s. The sum over b covers the legal action set L(s), including Stop. qₘₐₓ is the highest one-step score. T is the temperature, which defaults to 1. The function exp is the exponential function.

**Logic** Convert the one-step scores to positive weights, then divide each weight by their sum. Subtracting the highest score from every score prevents numerical overflow. The lower the temperature, the more probability concentrates on the opponent’s highest-scoring action.

### Root Node and Search Budget

`_tactical_action()` compares candidate actions at the root. If the search does not reach the end of the game, it deducts 0.14 points from an action’s total for each time its destination appears among the starting squares of the player’s last eight decisions. In a tie, the first action fully evaluated wins.

Each decision has a shared budget of **300 ms**, with no node cap. The cache key includes the search depth, player states, and remaining food. The search checks the clock every 48 uncached nodes. If interrupted, it returns the best fully evaluated root action. If none has been fully evaluated, it uses the first legal action in the search order.

## 5. Worked Game Example

Using an earlier replay of RANDOM942, we re-evaluate the position just before move 121 with the current algorithm. Red 0 is at (8, 3), carrying one food dot. Moving east picks up another dot. Moving north takes the player around the wall on the left.

### Taking the Maximum at a Teammate Node

Suppose Red 0 moves east and Blue 1 then moves north. Six levels remain when Red 2 gets a turn. The search continues from each of Red 2’s actions and yields the following scores.

| Red 2’s action | South | Stop | North | West |
|---|---:|---:|---:|---:|
| Recursive value for Red | **0.741** | 0.701 | −13.237 | −12.708 |

Red 2’s node returns the maximum value of 0.741. Blue 1’s move north resulted in no deposit or capture, so one level up, the branch value for Blue 1 moving north is also 0.741.

### Computing the Expected Value at an Opponent Node

| Red 0’s first move | Blue 1’s response | Blue’s one-step score q | Blue’s action probability | Red’s branch value Q |
|---|---|---:|---:|---:|
| East | North | −0.20 | 99.99925% | 0.741 |
| East | Stop | −12.60 | 0.00041% | 20.806 |
| East | East | −12.80 | 0.00034% | 20.956 |
| North | North | −7.15 | 40.18% | 7.802 |
| North | Stop | −7.35 | 32.89% | 13.906 |
| North | East | −7.55 | 26.93% | 14.056 |

Softmax is applied separately to each group of three rows. After Red 0 moves east, Blue gives the highest score to moving north, so that row receives almost all the probability. The other two responses strongly favor Red, but the model rarely selects them. The weighted average of the three branches gives Red just 0.741 points for moving east.

### Comparing Actions at the Root

| Red 0’s action | North | Stop | East | South |
|---|---:|---:|---:|---:|
| Final score | **11.494** | 3.721 | 0.741 | −4.604 |

Red 0 chooses to move north. All actions by Blue 1 and Red 2 in the tree are simulated. The game engine executes only the single move chosen by Red 0.

## 6. Experimental Results

All games used the same opposing team and an environment seed of 0. RANDOM901–950 and RANDOM1101–1150 comprise 100 maps. The teams played twice on each map, switching colors between games. Each row below covers 200 games.

### Current and Previous Versions

| Teammate model | Internal time limit | Node cap | Wins / Draws / Losses | Our points | Mean time |
|---|---:|---:|---:|---:|---:|
| One-step greedy | 105 ms | 5,200 | 65 / 119 / 16 | 314 | 9.21 ms |
| **Teammate MAX** | **300 ms** | **None** | **77 / 106 / 17** | **337** | **38.39 ms** |

The current version outscored its opponent 337 to 157 in match points and banked 198 food dots to the opponent’s 73. Of 30,000 decisions, 49 reached the internal time limit. The referee recorded no timeouts.

The current version gained 7 points on the first set of maps and 16 on the second. A paired bootstrap with 10,000 resamples by map gave a 95% interval for the change in points ranging from a loss of 16 to a gain of 61. Both the teammate model and the computational budget changed between versions, so the full 23-point difference cannot be attributed to Teammate MAX alone.

### Earlier Controlled Experiments

The following experiments used earlier versions of the code. Within each group, the maps and opponent were the same. The scores of 328 and 339 both come from earlier versions.

#### Opponent Models

| Model | Assumption about the opponent’s choice | Wins / Draws / Losses | Points |
|---|---|---:|---:|
| Minimax | Chooses the worst branch for our team | 40 / 159 / 1 | 279 |
| Uniform Expectimax | All legal actions are equally likely | 30 / 89 / 81 | 179 |
| Softmax Expectimax | Probabilities depend on one-step scores | 70 / 118 / 12 | 328 |

Minimax produced 157 draws with a score of 0–0. With uniform probabilities, 23 of those games became wins and 65 became losses. With Softmax, 53 became wins and 10 became losses. Whether reducing draws improves the point total depends on how many become wins.

| Temperature | 0.1 | 0.25 | 0.5 | 1 | 2 | 5 |
|---|---:|---:|---:|---:|---:|---:|
| Points | 312 | 291 | 320 | 328 | 265 | 244 |

A temperature of 1 scored highest on these maps. These maps were used repeatedly during development, so the results apply only to this set of tests.

#### Teammate Prediction and Search Budget

- **One-step greedy** expands only the teammate action with the highest one-step score.
- **Shared tree** lets both teammates optimize the team’s value together. When the teammate’s turn comes, six of the original eight moves usually remain.
- **Separate tree** starts a fresh eight-move search on the teammate’s first turn, selects one action, and returns to the outer search. The two trees share a time limit.

| Method | Node cap | Time limit | Interruption rate | Points |
|---|---:|---:|---:|---:|
| One-step greedy | 5,200 | 105 ms | 0.08% | 328 |
| Shared tree | 5,200 | 105 ms | 50.45% | 40 |
| Shared tree | None | 105 ms | 4.37% | 289 |
| Shared tree | None | 300 ms | 0.16% | 339 |
| Separate tree | None | 300 ms | 22.19% | 122 |

An interruption occurs when the program exhausts its internal budget before it finishes comparing all candidate actions. The referee recorded no timeouts in any of the five groups. The shared tree expands more teammate branches. Under the same node cap, more than half of its searches were interrupted.

We replayed the 339-point shared-tree version’s 29,800 decisions offline, giving the predictor the actual response of the visible opponent who moved between the two teammates’ turns. Accuracy in predicting the teammate’s next move rose from 48.00% with one-step greedy prediction to 50.99% with a six-move search and 59.00% with an eight-move search. During live play, the search must also consider several possible opponent responses separately. Choosing a prediction depth requires checking prediction accuracy, the search interruption rate, and match points together.
