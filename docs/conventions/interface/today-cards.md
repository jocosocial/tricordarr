# Today Cards

- Build every card on `TodayCard`. It owns the title row, the dismiss button and the padding.
- Put cards directly inside `TodayCardsView`, which owns the space between them. Never wrap a card to space it. On a
  tablet, `TodayCardColumns` puts them side by side and is the only other parent allowed.
- Give a new card a slot in `TodayColumns.ts`, in the phone's order and in a tablet column, and an entry in
  `useTodayCardsShown()`.
- Show the same content on a phone and a tablet. Only the arrangement changes.
- Write each card as one file in `src/Components/Cards/MainScreen` with two components. The outer one decides whether to
  show the card and returns `null` if not. The inner one renders it and holds its queries, so a hidden card fetches
  nothing.
