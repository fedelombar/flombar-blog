export default function Layout({ children }) {
  return (
    <article className="mx-auto mb-10 max-w-2xl pt-6 text-gray-800 dark:text-gray-300 md:pt-12">
      {children}
    </article>
  );
}
