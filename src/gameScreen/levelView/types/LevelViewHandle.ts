/** GameScreen can request transitions without owning animation. */
type LevelViewHandle = Readonly<{
	close:(hideBookFirst?:boolean) => Promise<boolean>,
	handleBookShortcut:(action:'toggle'|'hide') => boolean
}>;

export default LevelViewHandle;