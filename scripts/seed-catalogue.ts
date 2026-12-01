import { closeDatabase, execute } from "../lib/db";
// The two demo courses that used to be seeded here were removed: the site shows only real courses.
await execute({
  sql: "INSERT OR IGNORE INTO content(kind,slug,title,summary,body,category,published,extra) VALUES ('course','free-polity-starter','Free Polity Starter Mock','Take your first step with a focused introduction to UPSC-style polity practice.','An introductory 10-question polity practice test. Access will open once the learning platform is connected.','Test Series',1,?)",
  args: [JSON.stringify({ free_mock: true, price_paise: 0, question_count: 10, minutes: 15 })],
});
console.log("Created the free mock-test listing.");
closeDatabase();
