export function ErrorList({ errors }: { errors: string[] }) {
  return (
    <section role="alert" className="paper border-t-8 border-berry p-5 xl:p-6">
      <h2 className="font-display text-3xl leading-none font-bold text-berry">
        These files can't be matched yet
      </h2>
      <ul className="mt-3 max-w-[80ch] list-disc space-y-2 pl-5 break-words marker:text-berry">
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </section>
  )
}
