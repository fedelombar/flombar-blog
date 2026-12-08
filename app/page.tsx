import { Posts } from "./posts";
import { getPosts } from "./get-posts";
import { Laptop } from "./laptop";

export const revalidate = 60;

export default async function Home() {
  const posts = await getPosts();
  return (
    <>
      <Posts posts={posts} />
      <Laptop />
    </>
  );
}
