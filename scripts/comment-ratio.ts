import ts from 'typescript'

export const maxCommentShare = 0.1
export const commentLineAllowance = 4

const excludedPathPatterns = [
  /(^|\/)fixtures\//,
  /-fixtures?\.ts$/,
  /\.test-data\.ts$/,
  /\.generated\.ts$/,
]

export type SourceText = { path: string; text: string }

export type LineCounts = { codeLines: number; commentLines: number }

export type CommentHeavyFile = LineCounts & { path: string }

export function isCheckedPath(path: string): boolean {
  return !excludedPathPatterns.some((pattern) => pattern.test(path))
}

// A non-blank line that no token touches holds only comment text, so strings,
// templates and JSX text that look like comments stay code. `{/* */}` is a JSX comment.
export function countLines({ path, text }: SourceText): LineCounts {
  const sourceFile = ts.createSourceFile(path, text, {
    languageVersion: ts.ScriptTarget.Latest,
    jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
  })
  const lineStarts = sourceFile.getLineStarts()
  const touchedByToken = new Uint8Array(lineStarts.length)

  const visit = (node: ts.Node): void => {
    if (ts.isJsxExpression(node) && !node.expression) return
    const children = node.getChildren(sourceFile)
    if (children.length > 0) return children.forEach(visit)
    const start = node.getStart(sourceFile)
    const tokenText = text.slice(start, node.getEnd()).trimEnd()
    if (tokenText === '') return
    const firstLine = sourceFile.getLineAndCharacterOfPosition(start).line
    const lastLine = sourceFile.getLineAndCharacterOfPosition(
      start + tokenText.length - 1,
    ).line
    touchedByToken.fill(1, firstLine, lastLine + 1)
  }
  visit(sourceFile)

  const counts: LineCounts = { codeLines: 0, commentLines: 0 }
  lineStarts.forEach((lineStart, line) => {
    const lineText = text.slice(lineStart, lineStarts[line + 1] ?? text.length)
    if (lineText.trim() === '') return
    if (touchedByToken[line]) counts.codeLines += 1
    else counts.commentLines += 1
  })
  return counts
}

export function isCommentHeavy({ codeLines, commentLines }: LineCounts) {
  if (commentLines <= commentLineAllowance) return false
  return commentLines / (codeLines + commentLines) > maxCommentShare
}

export function findCommentHeavyFiles(files: readonly SourceText[]): CommentHeavyFile[] {
  return files
    .filter((file) => isCheckedPath(file.path))
    .map((file) => ({ path: file.path, ...countLines(file) }))
    .filter(isCommentHeavy)
}
