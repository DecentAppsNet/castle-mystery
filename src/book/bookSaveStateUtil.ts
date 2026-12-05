/** Clears all save state associated with a book, which includes levels associated with the book and pending level changes.
*/
export async function clearBookAssociatedSaveState(_bookUrl:string):Promise<void> {
  /*
  Guidelines:
    * Don't return failures. 
    * Delete in top-to-bottom order, purposefully creating temporary orphans.
    * Don't try to be atomic in deletes.
    * Avoid loading data that isn't actually needed - more opportunities for failure.
    * No directed IndexedDb calls or even /src/pathStore calls. Call through a /src/persistance/ file instead. Add more APIs to that data access layer if needed.
    * No logic is needed to protect against two+ books referencing the same level.
    * This function will be called solely from the bookSaveCoordinator, which will settle any pending writes in regard to book state before continuing.
    * No guards against other persistent storage changes (e.g. level save state, level changes) are needed.
  */

  /* Proposed algorithm:
    For the bookUrl, look up level URLs associated with it. 
    Delete book save state just for the bookUrl-based key.
    For each level URL
      Delete level save state
      Delete level change queue state
  */
}