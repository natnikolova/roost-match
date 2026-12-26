/** What the user should know about the files as a whole. */
export function Notices({ notices }: { notices: string[] }) {
  if (notices.length === 0) return null
  return (
    <section className="rounded-lg border border-slate-300 bg-white p-4">
      <h2 className="font-semibold">About these files</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 break-words">
        {notices.map((notice) => (
          <li key={notice}>{notice}</li>
        ))}
      </ul>
    </section>
  )
}
