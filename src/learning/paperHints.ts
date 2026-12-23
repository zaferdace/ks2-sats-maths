// Keyed by stable paper IDs so resumed attempts receive the same guidance.
export const paperHints: Record<string, [string, string, string]> = {
  'rp-2024-2-16': [
    'Write 9,658,214 in a place value chart.',
    'Count left from the units. Each step makes the same digit worth ten times more.',
    'Check each statement by multiplying the stated digit by its column value.',
  ],
  'rp-2025-2-06a': [
    'Locate the hundred thousands column in 5,639,728.',
    'Find the thousands group between the commas. It has hundreds, tens and units of thousands.',
    'Read just the first digit of that group. The question asks for a symbol, not the full place value.',
  ],
  'rp-2025-2-06b': [
    'Start at 5,639,728. Which place changes when you add two thousand?',
    'Put the 2 in the thousands column. Leave the final three digits alone.',
    'Combine the extra thousands with the 9 already there. Carry into the next column when you reach ten thousands.',
  ],
  'rp-2025-3-09b': [
    'The number after “than” is the starting point. Mark 7.',
    'Travel 16 units left. Count how many jumps take you to zero.',
    'Subtract those jumps from 16. Use the remaining jumps to the left of zero, keeping the negative sign.',
  ],
  'rp-2025-3-14a': [
    'Test each y by adding four before checking for primes.',
    'A prime has exactly two factors. Rule out even sums above two.',
    'Check for any other factor pairs. Select the input y, not its sum with 4.',
  ],
  'rp-2025-3-14b': [
    'The square must be y + 4. Write out each possible sum.',
    'List 1 × 1, 2 × 2, 3 × 3 and 4 × 4 beside your sums.',
    'Locate a matching sum, then trace back to the original y.',
  ],
  'rp-2026-2-15': [
    'All three missing values are divisors. Start by comparing 24 and 2.4.',
    'For B the starting amount is unchanged but the result halves. What happens to the divisor?',
    'For C divide 2.4 by 1.2. Check each row by multiplying its result by its missing divisor.',
  ],
  'rp-2026-3-03a': [
    'Find Auckland and Queenstown in the temperature column.',
    'Mark 11°C and −2°C on opposite sides of zero. You need the gap between them.',
    'Add the distance from −2°C to zero to the distance from zero to 11°C. A difference in temperature here is positive.',
  ],
  'rp-2026-3-03b': [
    'Locate Christchurch in the table. What is the starting temperature?',
    'Mark 5°C and move left for a fall of six degrees.',
    'Work out 5°C − 6°. Continue any spare jumps to the left of zero.',
  ],

  'rp-2024-2-06': [
    'List whole numbers strictly between “236” and “245”.',
    'Keep only numbers with “3” in the tens column. Which end of your list can you cross out?',
    'Check the units digit of each remaining number. Olivia wants an even number.',
  ],
  'rp-2024-2-09': [
    'Look for two divisions with matching results.',
    'Compare dividing by 10 with dividing by 100. How many places does each digit move?',
    'Try grouping calculations whose starting number and divisor both increase tenfold. Write their shared value as a decimal.',
  ],
  'rp-2024-2-14': [
    'Sketch four equal groups for the whole class.',
    'Sam gets three groups. “7” pupils vote for Alex. Which group do they fill?',
    'If a quarter of the class has “7” pupils, how many pupils are in all four groups together?',
  ],
  'rp-2024-2-15': [
    'Read “3.207 × 100” and the other side as equal amounts.',
    'Find the left side by moving every digit two places up the place-value chart.',
    'The missing number is multiplied by 10. Divide your left-hand result by 10 to undo that step.',
  ],
  'rp-2024-3-15': [
    'Draw a bar for “680” pupils. Only part of that bar represents dog owners.',
    'Find 35% by combining three lots of 10% and half of 10%.',
    'The “159” boys are inside the dog-owning group. Subtract them from that group to count the girls.',
  ],
  'rp-2025-2-02a': [
    'Trace the arrow labelled “Add 100 ↓”. Which filled cell is directly below the gap?',
    'Start at “5,350”. To reach the missing cell move one row up.',
    'Going up undoes adding 100. Subtract 100 from 5,350 and check by moving down again.',
  ],
  'rp-2025-2-02b': [
    'Find the missing cell on the row with “7,550”.',
    'Follow the arrow labelled “Add 1,000 →”. The gap is one step to the right.',
    'Start with 7,550 and add one thousand. Which place changes?',
  ],
  'rp-2025-3-01': [
    'Look for “8” in one specific column of each number.',
    'In “84,623”, start with the units on the right. Count four digits, ignoring the comma.',
    'Test the digit immediately to the left of the last comma in each number. Only the thousands digit counts.',
  ],
  'rp-2025-2-23': [
    'Mark A, B and C in order. The whole distance is AC.',
    'Draw four equal sections from A to C. The first three together measure “24 km”.',
    'Divide 24 by 3 to find one section. Count the sections from B to C only.',
  ],
  'rp-2026-2-21': [
    'Draw five equal parts for the paint mixture. Which are blue and which are yellow?',
    '“3.5 litres” fills two blue parts. Find one part by dividing by 2.',
    'Count the yellow parts left after the two blue ones. Multiply the size of one part by that count.',
  ],

  'rp-2024-3-22a': [
    'Which colour is known? Trace the rule from white to black.',
    'The 12 white beads form the input. The brackets tell you which operation comes first.',
    'Multiply 12 by 3, then add the four extra black beads once.',
  ],
  'rp-2024-3-22b': [
    'The 25 black beads are the output. Trace the bead rule backwards.',
    'The last step added four extra beads. Undo it before making equal groups.',
    'Subtract 4 from 25, then divide the rest by 3. Try your white count in the original rule.',
  ],
  'rp-2024-2-25': [
    'Read each row as a separate pair of a and b.',
    'In row one, triple 2. How much must you remove to leave 2?',
    'In row two, add 13 back to 2 before dividing by 3. Check each pair in 3 × b − a.',
  ],
  'rp-2024-2-11': [
    'Read the last heading as the size of one group. Each adult has one group.',
    'For A, split 20 children into groups of 4. Count the groups.',
    'For B, draw 3 groups of 8. Check each row by dividing children by adults.',
  ],
  'rp-2025-2-14': [
    'A tick marks a journey, not a mile. Read the distance on each heading.',
    'Count ticks down each route column. The two 4.3 mile journeys count separately.',
    'Multiply each distance by its tick count, then add the four distances for the week.',
  ],
  'rp-2025-3-10': [
    'Underline the animal and measurement in the first claim.',
    'Follow the animal column to the matching measurement row. Check the units before comparing.',
    'Test each statement separately. For a difference subtract the smaller measurement from the larger in the same units.',
  ],
  'rp-2026-2-04': [
    'The 468 children include Year 4. Which other years have counts?',
    'Combine 119, 118 and 117 to count everyone outside Year 4.',
    'Subtract that sum from 468. Add your result back to check the school total.',
  ],
  'rp-2024-3-23': [
    'Count flat faces, including those you cannot see. Start with opposite pairs on the cube.',
    'The prism has two pentagonal ends. Each edge of one end gives one side face.',
    'The pyramid has one triangular base. Add one triangular face for each base edge.',
  ],

  'rp-2024-2-13': [
    'Count vertices, the points where edges meet. Start with the cube and include hidden corners.',
    'For each pyramid count its base corners, then add the shared tip only once.',
    'A prism has two matching ends. Count both triangles for C, then check each number has a home.',
  ],
  'rp-2024-3-20': [
    'Use a square grid corner as a 90° tester. Compare it with each corner inside A.',
    'Count only angles narrower than the tester. A right angle itself does not count.',
    'Repeat for B, C and D. Stop and recount any shape with exactly two qualifying corners.',
  ],
  'rp-2025-2-04': [
    'Read A, B, C and D in the stated order. Start with the point on the vertical axis.',
    'Trace each point down to the horizontal scale for x. A point on the vertical axis has no sideways movement.',
    'Read across to the vertical scale for y. Put x first and check that the two readings meet on the right letter.',
  ],
  'rp-2025-3-09a': [
    'Measure the spaces between 0 and 5. Count gaps, not the marks at their ends.',
    'Divide 5 by that count to get one step. Now count steps from zero to the arrow.',
    'The arrow lies left of zero. Subtract the total step distance from zero, remembering the sign.',
  ],
  'rp-2026-2-22a': [
    'The middle is 3, not the answer. Mark the known end at 10.',
    'Work out the distance from 3 to 10. The two halves must match.',
    'Travel that same distance left from 3. Check your two ends average to 3.',
  ],
  'rp-2026-2-22b': [
    'Mark −100 and 20 on opposite sides of zero.',
    'Combine the distance to zero with the next 20 units. Halve the whole distance.',
    'Move that half-distance right from −100. Check you get the same point travelling left from 20.',
  ],
  'rp-2026-3-08a': [
    'Mark the points at the start of January and May. You need growth, not just the May height.',
    'Read the centimetres at each point. Each scale interval represents 2 cm.',
    'Subtract the January height from the May height. Add the growth back to check.',
  ],
  'rp-2026-3-08b': [
    'Locate the final point on the plant graph and read its height in centimetres.',
    'Halve that height. Trace horizontally from this value on the vertical axis to the line.',
    'Drop down from the crossing. The month begins at the date just before the crossing, not the date after it.',
  ],
  'rp-2026-3-12a': [
    'Focus on B. Imagine a vertical line passing through the point.',
    'Read where it meets the horizontal scale. This is your first coordinate.',
    'Trace sideways from B for the second coordinate. Starting at the origin, go across then up to check.',
  ],
  'rp-2026-3-20a': [
    'Locate the right angle. The drawing may not look accurate, so use the isosceles property.',
    'Remove 90° from the triangle total of 180°. Two corners share what remains.',
    'The angles opposite equal sides match. Divide the remainder by two for angle a.',
  ],

  'rp-2024-2-02': [
    'Amir got change. How much of the £2 did the shop keep?',
    'Subtract £1.50 and express the difference in pence.',
    'Pick one fruit price. Subtract it from the spend and look for that second price in the table.',
  ],
  'rp-2024-2-04': [
    'Look for two consecutive filled places.',
    'Use the jump from 1 to 7 to measure one step.',
    'Add that step for each move right. Subtract it for each move left, crossing zero if necessary.',
  ],
  'rp-2024-2-05': [
    'Start where B is multiplied by 3.',
    'Which single digit times 3 ends in 2?',
    'Carry the tens from that product into the next column before finding the remaining digits.',
  ],
  'rp-2024-2-07': [
    'Imagine opening one packet. How many envelopes would fall out?',
    'There are 40 groups of 25, not 40 loose envelopes.',
    'Find the number in four packets first. Ten such sets fill the box.',
  ],
  'rp-2024-2-10': [
    'First cross out numbers with more than two factors.',
    'Test the odd numbers for divisibility by 3 and 5. Check any other possible factors too.',
    'For each prime left on the list, look two places further along the number line for another prime.',
  ],
  'rp-2024-2-17': [
    'Chen’s change tells you what was not spent.',
    'Subtract £3.85 from £10. Now add the three visible prices in pence.',
    'Take those three prices away from the spend. The difference belongs to the butter.',
  ],
  'rp-2024-2-19': [
    'Compare filled seats at both times. The 40 seats are empty.',
    'Subtract 40 from the capacity of 1,250 to find the later attendance.',
    'Subtract the 880 already seated at 7 pm from the later count.',
  ],
  'rp-2024-2-20': [
    'Sketch one school day with two gaps for breaks.',
    'Count lunchtime in two parts, up to 1 pm and after it. Add the morning break.',
    'Multiply the daily minutes by five. Group the result into sixties for hours and spare minutes.',
  ],
  'rp-2024-2-22': [
    'Each friend contributes one distance, even if two distances match.',
    'Line up all five decimal points and add the tenths before the whole kilometres.',
    'Share the sum equally among the five friends. Check the mean lies between the shortest and longest trips.',
  ],
  'rp-2024-2-23': [
    'Only the last tray matters. Full trays each take 12 seeds.',
    'Find the largest multiple of 12 below 940. Subtract it from 940.',
    'Put the leftover count over 12 spaces in one tray. Divide both parts by a common factor.',
  ],
  'rp-2024-2-24': [
    'Use the most restrictive clue first. Which cards can be cubes?',
    'List small cubes and reserve the matching card before testing squares.',
    'For D, divide both 80 and 120 by the same card. Check the remaining card against both multiples for C.',
  ],
  'rp-2024-2-26': [
    'Picture moving sideways without going up or down.',
    'Check the second coordinate stays fixed. Left makes the first coordinate smaller.',
    'Subtract 4 from each starting x, including negative ones. Match the result to the ending x.',
  ],
  'rp-2024-3-02': [
    'Mark −40 on a line with zero to its right.',
    'Warming means moving towards zero here.',
    'Take ten steps right. Check that the temperature is still below zero.',
  ],
  'rp-2024-3-03': [
    'Jack buys one of each drink. Find their combined price first.',
    'Put the milk and juice in pence so the decimal points cannot slip.',
    'Subtract their sum from 500p. Add the change back to check the £5 payment.',
  ],
  'rp-2024-3-04': [
    'Which two hundreds enclose 3,476 km?',
    'Mark the halfway point between 3,400 and 3,500.',
    'Compare 3,476 with that halfway point. Keep the nearer hundred and zero the last two digits.',
  ],
  'rp-2024-3-05': [
    'Use CVI to see how symbols combine.',
    'Group thousands, hundreds, tens and ones. M is 1,000, D is 500, C is 100 and L is 50.',
    'Read X as ten, V as five and I as one. Subtract a smaller symbol placed before a larger one, then add the groups.',
  ],
  'rp-2024-3-06a': [
    'Think of 12 shaded parts out of 20.',
    'Both numbers are even. Halve both and see whether you can halve again.',
    'Check that the top and bottom were divided by the same factor and no factor greater than one remains.',
  ],
  'rp-2024-3-06b': [
    'Look for a number dividing both 12 and 15.',
    'Their digit sums are multiples of 3. What does that tell you?',
    'Divide both by 3 and match the resulting pair to a choice. Check by scaling back up.',
  ],
  'rp-2024-3-06c': [
    'Group the 16 pieces into equal bundles without splitting the 12 selected pieces.',
    'Try bundles of four. Count selected bundles and total bundles separately.',
    'Keep the selected count on top. Multiply both new counts by four to check against 12 and 16.',
  ],
  'rp-2024-3-07': [
    'Emma finished at 9. Read her steps from the bottom upwards.',
    'Undo division by 3 with multiplication. Then undo adding 11.',
    'Halve what remains to undo the first doubling. Run the original steps to see if you reach 9.',
  ],
  'rp-2024-3-09': [
    'Which column counts groups of seven days?',
    'For A and B multiply each number of weeks by 7.',
    'For C start with 105 days. Divide by 7 and check by converting back to days.',
  ],
  'rp-2024-3-11': [
    'Look at the units. A minus 5 must end in 8.',
    'A single digit cannot do that alone. Exchange a ten and solve 10 + A − 5 = 8.',
    'Reduce the tens above by one before continuing left. Check by adding the difference back.',
  ],
  'rp-2024-3-12': [
    'Each card shows a division. The top number goes inside the division.',
    'Turn all four fractions into decimals using numerator divided by denominator.',
    'Line up decimal points and compare tenths, then hundredths. Move the original fractions into that order, smallest first.',
  ],
  'rp-2024-3-13': [
    'Each row describes several boxes of one size.',
    'Multiply each mass by the number of boxes of that size. For example, start with 8 lots of 4 kg.',
    'Add the four products. Check your counts cover all 20 boxes and your unit is kilograms.',
  ],
  'rp-2024-3-17': [
    'A common factor has to work twice.',
    'Divide 54 by the candidate. A remainder rules it out immediately.',
    'For every survivor, divide 72 by it too. Mark true only for two exact divisions.',
  ],
  'rp-2024-3-18': [
    'Layla saves at two different rates. Mark the end of week ten.',
    'Remove 10 lots of £2 from her £65 target.',
    'Divide the shortfall by £3 to find the extra weeks. Include the first ten weeks in your total.',
  ],
  'rp-2024-3-19': [
    'Read 436A as a number between 4,360 and 4,369.',
    'Compare it with 12 × 300 and 12 × 400 to find the hundreds digit of B64.',
    'Multiply your B64 by 12 and add the remainder of 1. Read A from the units column.',
  ],
  'rp-2025-2-03': [
    'Both children have repeated coins. Count every copy.',
    'Change £2 to 200p. Add Layla’s coins, then add Adam’s separately.',
    'Take the smaller total from the larger. Check you counted three 50p coins for Adam.',
  ],
  'rp-2025-2-05': [
    'Starting at zero means every landing is a whole number of eights.',
    'Find an easy nearby multiple such as 8 × 10.',
    'Count in steps of eight from there or divide each candidate by 8. Reject a non-zero remainder.',
  ],
  'rp-2025-2-07a': [
    'Find kilograms on the conversion graph. That is the starting unit.',
    'Begin at 5 kg and trace horizontally to the line.',
    'Drop straight down to the pounds axis. Count the spaces between labels to read the scale.',
  ],
  'rp-2025-2-07b': [
    'This time the starting value is in pounds.',
    'Find 7 on the pounds axis and go vertically up to the line.',
    'Read across to kilograms. Check the small divisions before writing the reading.',
  ],
  'rp-2025-2-09a': [
    'Ali needs complete groups of three red counters.',
    'Find the largest multiple of 3 no greater than 35.',
    'Use the number of groups, not the spare counters. Check another group would need more than 35.',
  ],
  'rp-2025-2-09b': [
    'Maria wants the leftover green counters.',
    'Make as many full groups of four as possible from 35.',
    'Subtract the largest fitting multiple of 4 from 35. The remainder must be below 4.',
  ],
  'rp-2025-2-11': [
    'Draw the 860 km road as three connected sections.',
    'Add 331 km and 295 km to cover the two known sections.',
    'Subtract that sum from 860 km. All three sections should add back to the Paris to Munich distance.',
  ],
  'rp-2025-2-13': [
    'Draw four tickets and write £28 on each.',
    'Find the cost of two tickets and double it. Keep this total for comparison.',
    'Evaluate each proposed calculation separately. Different groupings can represent the same four lots of £28.',
  ],
  'rp-2025-2-16': [
    'Compare both boxes in kilograms using two decimal places.',
    'A quarter is 25 hundredths. Add that to one whole and write 1.4 with a final zero.',
    'Line up the decimal points and subtract the smaller mass from the larger.',
  ],
  'rp-2025-2-17': [
    'Mark 500 g on a kilogram scale. What fraction of a kilogram is it?',
    'Divide £6 by 4 to price a kilogram of rice.',
    'Halve that price for 500 g. Check how many such portions make 4 kg.',
  ],
  'rp-2025-2-18': [
    'Compare each fraction with two thirds, not with the previous row.',
    'For a candidate a/b, compare 3 × a with 2 × b. These count equal-sized pieces.',
    'Mark true only when the first product is larger. Equal fractions do not qualify.',
  ],
  'rp-2025-2-19': [
    'The £780 covers everyone. The other prices are per pupil.',
    'Divide by 12 to find one pupil’s budget. Combine £27 travel and £16 food.',
    'Take the combined cost away from one pupil’s budget to isolate the hotel charge.',
  ],
  'rp-2025-2-21': [
    'Make £1 twice, first with pennies and then with ten-pence coins.',
    'Multiply each coin count by its own mass, 3.56 g or 6.5 g.',
    'Compare the two total masses by subtraction. The values in pounds are equal, the weights need not be.',
  ],
  'rp-2025-2-22': [
    'Imagine filling one layer of the cuboid with unit cubes.',
    'Multiply two perpendicular base lengths to count a layer.',
    'Multiply that count by the height. The answer counts cubes, so use cubic units.',
  ],
  'rp-2025-3-02': [
    'Split the spoken number into millions and thousands.',
    'Write a millions group of 1, a thousands group of 050 and three zeros for units.',
    'Compare from the left. Select only numbers strictly below that boundary.',
  ],
  'rp-2025-3-03': [
    'Find the hundreds on either side of 15,961.',
    'Check the tens digit against 5. Be ready for a carry through the 9.',
    'Choose between 15,900 and the next hundred. Check that your result ends in two zeros.',
  ],
  'rp-2025-3-04': [
    'Jack paid for two equal kilograms of pears.',
    'Convert £3.28 to pence before sharing it.',
    'Divide the pence by 2 and write the price in the requested unit. Double it to check.',
  ],
  'rp-2025-3-05': [
    'Start P at (5, 8). Separate sideways moves from vertical moves.',
    'Change x by 4 right and 2 left. Neither changes y.',
    'Take 6 from the original y. Write the final x before the final y.',
  ],
  'rp-2025-3-06': [
    'Start with the truck empty. What does one box add?',
    'Multiply the 25 kg per box by all 8 boxes.',
    'Add the load to 2,250 kg. Check your answer is heavier than the empty truck.',
  ],
  'rp-2025-3-08': [
    'Use pence for Ken’s three prices.',
    'Add 80p, 250p and 115p before thinking about change.',
    'Take that sum from 2,000p. Check the change and the spend make £20.',
  ],
  'rp-2025-3-11': [
    'Rewrite every fraction using its place value.',
    'Four tenths belongs in the first decimal place. Three thousandths belongs in the third.',
    'Write both with three decimal places. Work out each side before testing equality.',
  ],
  'rp-2025-3-13': [
    'Choose one form for every card, such as decimals.',
    'Divide fraction tops by bottoms and divide any percentage by 100.',
    'Pad decimals with zeros on the right. Compare tenths then hundredths and put the least first.',
  ],
  'rp-2025-3-15a': [
    'Each full T-shirt box contributes 50 shirts.',
    'Find the number of T-shirt boxes and multiply it by 5 first.',
    'Multiply that product by 10 to allow for 50 per box. Check you counted shirts, not dresses.',
  ],
  'rp-2025-3-15b': [
    'This time the dresses are known and the boxes are missing.',
    'Group the total number of dresses into forties.',
    'Divide the dress count by 40. Multiply the number of boxes back by 40 to check.',
  ],
  'rp-2025-3-18a': [
    'Metres are smaller than kilometres, so expect a larger number.',
    'There are 1,000 metres in each kilometre.',
    'Multiply 5.65 by 1,000. Move each digit three places to the left on a place-value chart.',
  ],
  'rp-2025-3-18b': [
    'You are changing centimetres into larger units.',
    'Group the centimetres in hundreds to make metres.',
    'Divide 35.5 by 100. Keep the half centimetre in your decimal answer.',
  ],
  'rp-2025-3-19': [
    'Equal blocks mean equal heights. Start with the taller tower.',
    'Divide its 22 cm by five to find the height of one block.',
    'Count the blocks on the smaller tower and multiply that count by the single-block height.',
  ],
  'rp-2026-2-01': [
    'Line up the four numbers at the units end.',
    'Each starts with one thousand. Compare hundreds before tens.',
    'When two hundreds digits match, compare tens then units. Keep the smaller number first.',
  ],
  'rp-2026-2-05': [
    'Jack pays with two notes. What do they make together?',
    'Write £10 and £5 as one amount with two decimal places.',
    'Subtract £11.79 from the payment. Add the book price back to check your change.',
  ],
  'rp-2026-2-06': [
    'Start with Ken’s 14 comics. Maria has one more.',
    'Stefan has three times Maria’s count, not Ken’s.',
    'Add Ken’s count, Maria’s count and three lots of Maria’s count. Check all three children are included.',
  ],
  'rp-2026-2-09': [
    'A claim about every multiple must work even for the first one.',
    'For “all multiples of A are multiples of B”, test A itself by dividing by B.',
    'A remainder gives a counterexample. If A contains whole groups of B, every copy of A does too.',
  ],
  'rp-2026-2-10': [
    'Sketch one necklace group with five blue and three red beads.',
    'Divide 30 by five to count the blue groups.',
    'Multiply that group count by three for the red beads. Add both colours for the full necklace.',
  ],
  'rp-2026-2-11': [
    'Trace the two lengths and two widths that make the 50 cm perimeter.',
    'Remove both 16 cm lengths from 50.',
    'The remainder covers two equal widths. Halve it and check by walking round all four sides.',
  ],
  'rp-2026-2-12': [
    'Write 349,909 on three separate lines. Always start from the original.',
    'For tens inspect units, for hundreds inspect tens, for thousands inspect hundreds.',
    'If the inspected digit is at least 5, add one to the place on its left. Replace all lower places with zeros, carrying as needed.',
  ],
  'rp-2026-2-14': [
    'Separate the oranges from the two pineapples. Use pence throughout.',
    'Remove 3 lots of 36p from 406p.',
    'Split what remains equally between the two pineapples. Give the price of just one.',
  ],
  'rp-2026-2-16a': [
    'Strictly less means equal fractions must be rejected.',
    'For each candidate, give it and two thirds the same denominator. For ninths multiply both parts of two thirds by 3.',
    'Compare the new tops. Mark true only for a smaller candidate numerator.',
  ],
  'rp-2026-2-16b': [
    'Use two fifths as your fixed benchmark.',
    'For eighths and fifths, try fortieths. Multiply top and bottom by the same factor.',
    'Count how many equal pieces each fraction represents. Accept only counts above the benchmark.',
  ],
  'rp-2026-2-17': [
    'Break the Paris road distance into groups matching the conversion fact.',
    'Count how many 8 km sections fit into 320 km.',
    'Each section is 5 miles. Multiply your section count by 5 and check that the number in miles is smaller.',
  ],
  'rp-2026-2-19': [
    'Six identical cans share the total mass. Check the unit in the answer box.',
    'Convert 2.49 kg to grams by multiplying by 1,000.',
    'Divide the grams by six. Check by multiplying one can’s mass back up.',
  ],
  'rp-2026-3-01': [
    'Picture 1.05 as one whole and five hundredths.',
    'Write all five numbers with matching decimal places, adding zeros on the right where needed.',
    'Compare tenths before hundredths. A number equal to 1.05 does not count as greater.',
  ],
  'rp-2026-3-02': [
    'Find Lara and Jacob in the wake-up table.',
    'Start at 6:30 and jump to the same minute in the next hour.',
    'Count the extra minutes up to 7:45. Add them to the 60 minutes already counted.',
  ],
  'rp-2026-3-04': [
    'Read the units as 8 minus B leaves 6.',
    'The hundreds show an exchange. Where did that extra hundred go?',
    'Use ten extra tens in the middle column. Solve 10 + A − 6 = 4, then check the whole subtraction.',
  ],
  'rp-2026-3-05': [
    'Keep the apples and peaches separate until you know each subtotal.',
    'Use 6 lots of 28p for apples and 7 lots of 32p for peaches.',
    'Add the two products in pence. Group each hundred pence into a pound.',
  ],
  'rp-2026-3-06': [
    'All the pieces can be counted in eighths.',
    'For each mixed number, replace one whole by eight eighths and add the spare eighths.',
    'Sort by the new numerators from least to greatest. Keep each original card attached to its new count.',
  ],
  'rp-2026-3-07': [
    'Which range of numbers has 5 in the tens column?',
    'List the multiples of six made with one-digit factors. Stop before 6 × 10.',
    'Find the product in the fifties and read back the factor Dev started with.',
  ],
  'rp-2026-3-10': [
    'Aim for 40. The closest sum can lie on either side.',
    'Start with 16. How far is each other card from the partner you would need for exactly 40?',
    'Repeat with the remaining pairs. Compare distances from 40, not just the sums.',
  ],
  'rp-2026-3-11': [
    'Match each box size to its own toys-per-box entry.',
    'Work out 46 lots of 14 and 62 lots of 10 separately.',
    'Include 70 lots of 6 for the small boxes. Add all three toy counts.',
  ],
  'rp-2026-3-13': [
    'Draw one bar for A and three copies of it for B.',
    'Count all the equal parts sharing the 600 g, including A.',
    'Divide by the number of parts to get A. Triple that mass for B and check the sum.',
  ],
  'rp-2026-3-15': [
    'Find a day’s production before counting boxes.',
    'Multiply the hourly 1,250 loaves by eight hours.',
    'Each box takes 40 loaves. Divide the daily output by 40 and check by multiplying back.',
  ],
  'rp-2026-3-16': [
    'Make a grid of tens and units using 2, 3 and 6. Repeating a digit is allowed.',
    'For A reject numbers divisible by 2, 3, 5 or 7. For B compare with the squares up to 8 × 8.',
    'For C count in sevens through the range of your grid. Check each chosen number uses only the cards.',
  ],
  'rp-2026-3-17': [
    'Give each fraction a bottom number of 10 or 100 where possible.',
    'For fifths multiply both parts by two. For twentieths multiply both parts by five.',
    'Read tenths in the first decimal place and hundredths in the second. Compare each with its printed decimal.',
  ],
  'rp-2026-3-18': [
    'Build one savings group from Layla’s £4 and her mum’s £1.',
    'Divide the £60 target by the combined value of one group.',
    'Count only Layla’s £4 contributions across those groups. Check by adding her mum’s share.',
  ],
};
