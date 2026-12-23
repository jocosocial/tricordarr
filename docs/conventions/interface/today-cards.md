# Today Cards

- Build every card on `TodayCard`. It owns the title row, the dismiss button and the padding.
- Put cards directly inside `TodayCardsView`, which owns the space between them. Never wrap a card to space it. On wide
  screens, `TodayCardColumns` splits them into two columns and is the only other parent allowed.
- Write each card as one file in `src/Components/Cards/MainScreen` with two components. The outer one decides whether to
  show the card and returns `null` if not. The inner one renders it and holds its queries, so a hidden card fetches
  nothing.
