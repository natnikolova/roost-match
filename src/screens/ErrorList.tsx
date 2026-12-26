export function ErrorList({ errors }: { errors: string[] }) {
  return (
    <section role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">
      <h2 className="font-semibold">These files can't be matched yet</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 break-words">
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </section>
  )
}
