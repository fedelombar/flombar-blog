import { Posts } from "./posts";
import { Hero } from "./hero";
import { getPosts } from "./get-posts";

export const revalidate = 60;

export default async function Home() {
  const posts = await getPosts();
  return (
    <>
      <Hero />
      <Posts posts={posts} />
    </>
  );
}
