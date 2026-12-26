/** What the user should know about the files as a whole. */
export function Notices({ notices }: { notices: string[] }) {
  if (notices.length === 0) return null
  return (
    <ul
      aria-label="About these files"
      className="max-w-[90ch] space-y-1.5 border-l-4 border-rule pl-4 break-words"
    >
      {notices.map((notice) => (
        <li key={notice}>{notice}</li>
      ))}
    </ul>
  )
}
