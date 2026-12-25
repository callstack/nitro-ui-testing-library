/** Sends touches and text input to the app's own window. Points are window coordinates. */
export declare const deviceDriver: {
  tap(x: number, y: number): Promise<void>
  drag(fromX: number, fromY: number, toX: number, toY: number, steps: number): Promise<void>
  /** Types into the focused input, like a keyboard. */
  insertText(text: string): void
  deleteBackward(): void
}
