/**
 * How each first name in the firm reads, so that avatars match names. The published data records no gender, and
 * nothing else in the explorer uses this list.
 *
 * Names commonly given to anyone, such as Jordan, Robin or Sam, and Vietnamese names used for both, such as An, Anh,
 * Minh and Linh, are unisex: those people get a hairstyle that reads either way and no beard. A test fails if the
 * data gains a first name that is not listed here.
 */

export type Presentation = "feminine" | "masculine" | "neutral";

/** First names drawn with feminine features: longer or tied-back hair, never a beard. */
export const FEMININE_NAMES = [
  "Ada", "Adriana", "Aisha", "Alana", "Alexandra", "Alice", "Alicia", "Alison", "Allison", "Amanda", "Amara",
  "Amelia", "Amy", "Ana", "Angela", "Anita", "Anjali", "Ann", "Anna", "Anne", "Ashley", "Audrey", "Ava",
  "Barbara", "Beatrix", "Beatriz", "Becky", "Beth", "Bethany", "Brianna", "Bridget", "Caitlin", "Camila",
  "Candace", "Caroline", "Carrie", "Catherine", "Celeste", "Cheryl", "Chloe", "Christine", "Clara", "Claudia",
  "Cynthia", "Daisy", "Dalia", "Daniela", "Danielle", "Deborah", "Deepa", "Delphine", "Denise", "Diana",
  "Elaine", "Eleanor", "Elena", "Elise", "Elizabeth", "Ellen", "Emily", "Emma", "Erica", "Erin", "Esther",
  "Eva", "Fatima", "Fiona", "Frances", "Gabriela", "Gail", "Gemma", "Gina", "Grace", "Hala", "Hannah",
  "Harriet", "Heather", "Helen", "Holly", "Imogen", "Iris", "Isabel", "Jacqueline", "Jane", "Jasmine", "Jean",
  "Jen", "Jenna", "Jennifer", "Jenny", "Jessica", "Jill", "Jo", "Joanna", "Jocelyn", "Joyce", "Judy", "Julia",
  "Karen", "Karina", "Kate", "Katherine", "Kathleen", "Katie", "Kavita", "Keira", "Keisha", "Kiara", "Kim",
  "Kimberly", "Kristen", "Lara", "Lauren", "Layla", "Leila", "Lily", "Linda", "Lindsay", "Lisa", "Liz", "Lucía",
  "Lydia", "Lynn", "Maeve", "Mai", "Manuela", "Mara", "Marcia", "Margaret", "Maria", "María", "Mariam",
  "Mariana", "Marie", "Marisol", "Marissa", "Mary", "Maureen", "Maya", "Meera", "Megan", "Mei", "Melissa",
  "Michelle", "Mina", "Miriam", "Molly", "Nadia", "Naomi", "Natalie", "Neha", "Nicole", "Nora", "Opal", "Paige",
  "Pam", "Patricia", "Pooja", "Priya", "Priyanka", "Quynh", "Rachel", "Rebecca", "Renée", "Rosa", "Rosalind",
  "Rose", "Sabrina", "Sara", "Sarah", "Shannon", "Simone", "Sofia", "Sophia", "Stacy", "Stephanie", "Sue",
  "Tamara", "Tamsin", "Teresa", "Thao", "Tiana", "Tracy", "Trang", "Valeria", "Vanessa", "Vivian", "Vivienne",
  "Whitney", "Xenia", "Yasmin", "Yvonne", "Zahra", "Zara", "Zoe",
] as const;

/** First names drawn with masculine features: short hair, and a tidy beard for some. */
export const MASCULINE_NAMES = [
  "Aaron", "Abel", "Adam", "Adrian", "Albert", "Alejandro", "Amir", "Andrés", "Andrew", "Anthony", "Arjun",
  "Ben", "Benjamin", "Bernard", "Bill", "Brandon", "Brendan", "Brett", "Caleb", "Carlos", "Charles",
  "Christopher", "Colin", "Connor", "Cormac", "Daniel", "Danny", "David", "Dennis", "Derek", "Dev", "Diego",
  "Dominic", "Dylan", "Eduardo", "Emeka", "Eric", "Ethan", "Evan", "Farid", "Felix", "Francisco", "Frank",
  "Gabriel", "Gary", "George", "Gideon", "Gregory", "Hassan", "Hector", "Henry", "Hugo", "Ian", "Ibrahim",
  "Isaac", "Ivan", "Jake", "Jamal", "James", "Jason", "Jasper", "Javier", "Jay", "Jean-Paul", "Jeff", "Jeremy",
  "Jerry", "Jim", "Joe", "Joel", "John", "Jon", "Jonathan", "Jorge", "José", "Joseph", "Josh", "Juan", "Julian",
  "Justin", "Karim", "Keith", "Ken", "Kevin", "Khalil", "Leon", "Lionel", "Luis", "Malik", "Manuel", "Marcus",
  "Mark", "Martin", "Matt", "Matthew", "Max", "Michael", "Miguel", "Mike", "Nate", "Nathan", "Nathaniel",
  "Neil", "Nick", "Nikhil", "Noah", "Nolan", "Omar", "Oscar", "Patrick", "Paul", "Pedro", "Pete", "Philip",
  "Phong", "Quentin", "Rafael", "Rahul", "Raj", "Rami", "Ray", "Ricardo", "Richard", "Rick", "Rob", "Robert",
  "Rohan", "Samir", "Samuel", "Sanjay", "Sean", "Shawn", "Stephen", "Terence", "Thomas", "Tim", "Timothy",
  "Tom", "Tony", "Umar", "Victor", "Vijay", "Walter", "Wesley", "Will", "William", "Yusuf",
] as const;

/** First names given to anyone: drawn with a hairstyle that reads either way, never a beard. */
export const UNISEX_NAMES = [
  "Alex", "Amal", "An", "Andrea", "Anh", "Avery", "Cameron", "Chris", "Jordan", "Kelly", "Kerry", "Leslie",
  "Linh", "Minh", "Morgan", "Pat", "Riley", "Robin", "Rowan", "Sam", "Sasha", "Taylor", "Trinh", "Wei",
] as const;

const BY_NAME = new Map<string, Presentation>([
  ...FEMININE_NAMES.map((name) => [name, "feminine"] as const),
  ...MASCULINE_NAMES.map((name) => [name, "masculine"] as const),
  ...UNISEX_NAMES.map((name) => [name, "neutral"] as const),
]);

/** The first word of a display name: "María" for María Elena García, "Jean-Paul" for Jean-Paul Dalton. */
export function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] ?? "";
}

/** How a person's first name reads, or undefined for a name not yet listed. */
export function presentationOf(displayName: string): Presentation | undefined {
  return BY_NAME.get(firstName(displayName));
}
