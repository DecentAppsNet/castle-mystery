/** GameScreen commands and queries for the level view. */
type LevelViewHandle = Readonly<{
	close:(hideBookFirst?:boolean) => Promise<boolean>,
	handleBookShortcut:(action:'toggle'|'hide') => boolean,
	isScrubTracking:() => boolean
}>;

export default LevelViewHandle;