import { db } from "@/lib/db";
import LibraryClient from "@/components/LibraryClient";

export const revalidate = 0; // Dynamic data loading

export default async function LibraryPage() {
  // Look up default demo user
  let user = await db.user.findUnique({
    where: { email: "demo@example.com" },
  });

  if (!user) {
    // Create if missing
    user = await db.user.create({
      data: {
        email: "demo@example.com",
        username: "demouser",
        name: "Demo Reader",
        password: "password123",
      },
    });
  }

  // Fetch reviews written by user
  const reviews = await db.review.findMany({
    where: { userId: user.id },
    include: {
      work: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <LibraryClient
      initialLibrary={[]}
      initialHistory={[]}
      initialReviews={reviews}
    />
  );
}
