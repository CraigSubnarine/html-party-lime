// Game Night: the words, names and prompts. Plain English, family-friendly; adults: true marks the adults pack (on as a
// room setting). Written for this game. In Who Am I lists, '|' adds other accepted answers.

// Word categories: On Your Head plays any of them; Imposter uses the ones marked imp (simple things to give clues for).
// Trinidad & Tobago is one opt-in category for On Your Head, for playing with Trinis; nothing else is local.
const CATEGORIES = [
  { id: 'animals', name: 'Animals', imp: true, words: ['Dog', 'Cat', 'Elephant', 'Giraffe', 'Penguin', 'Kangaroo', 'Iguana', 'Parrot', 'Shark', 'Dolphin', 'Crab', 'Squirrel', 'Flamingo', 'Peacock', 'Hummingbird', 'Cow', 'Goat', 'Chicken', 'Monkey', 'Lion', 'Tiger', 'Snake', 'Frog', 'Turtle', 'Octopus', 'Horse', 'Pig', 'Duck', 'Owl', 'Bat', 'Spider', 'Butterfly', 'Mosquito', 'Cockroach', 'Zebra', 'Camel', 'Bear', 'Rabbit', 'Whale', 'Lobster'] },
  { id: 'foods', name: 'Food & Drink', imp: true, words: ['Pizza', 'Hot Dog', 'Ice Cream', 'Popcorn', 'Pancakes', 'Spaghetti', 'Sandwich', 'Burger', 'French Fries', 'Cake', 'Watermelon', 'Banana', 'Pineapple', 'Coconut', 'Mango', 'Egg', 'Cheese', 'Chocolate', 'Cereal', 'Sushi', 'Soup', 'Salad', 'Coffee', 'Orange Juice', 'Milkshake', 'Doughnut', 'Cookie', 'Lollipop', 'Rice', 'Fried Chicken', 'Tacos', 'Noodles', 'Lemonade', 'Cupcake', 'Strawberry', 'Toast', 'Curry', 'Burrito', 'Waffles', 'Bubble Gum'] },
  { id: 'places', name: 'Places', imp: true, words: ['Paris', 'New York', 'London', 'Tokyo', 'Egypt', 'Hollywood', 'Las Vegas', 'Rome', 'Australia', 'Mount Everest', 'Disneyland', 'Antarctica', 'The Beach', 'The Airport', 'A Hospital', 'A School', 'The Mall', 'A Restaurant', 'The Market', 'A Church', 'The Zoo', 'Space', 'The Moon', 'A Volcano', 'The Desert', 'A Rainforest', 'A Cinema', 'A Library', 'A Gas Station', 'The North Pole', 'A Farm', 'A Bakery', 'A Swimming Pool', 'A Waterfall', 'An Island', 'A Castle', 'A Cave', 'A Gym', 'A Museum', 'A Campsite'] },
  { id: 'jobs', name: 'Jobs', imp: true, words: ['Doctor', 'Teacher', 'Police Officer', 'Firefighter', 'Pilot', 'Chef', 'Taxi Driver', 'Fisherman', 'Farmer', 'Nurse', 'Dentist', 'Barber', 'Mechanic', 'Lawyer', 'Judge', 'Astronaut', 'Plumber', 'Electrician', 'Soldier', 'Lifeguard', 'Photographer', 'DJ', 'Singer', 'Builder', 'Hairdresser', 'Ice Cream Seller', 'Postman', 'Vet', 'Waiter', 'Security Guard'] },
  { id: 'home', name: 'Around the House', imp: true, words: ['Fridge', 'Toothbrush', 'Pillow', 'Remote Control', 'Fan', 'Hammock', 'Broom', 'Mirror', 'Washing Machine', 'Kettle', 'Toaster', 'Television', 'Lamp', 'Sofa', 'Bed', 'Curtains', 'Shower', 'Clock', 'Scissors', 'Mosquito Net', 'Bucket', 'Vacuum Cleaner', 'Iron', 'Microwave', 'Ladder', 'Umbrella', 'Phone Charger', 'Door Mat', 'Calendar', 'Wooden Spoon'] },
  { id: 'sports', name: 'Sports & Games', imp: true, words: ['Cricket', 'Football', 'Basketball', 'Swimming', 'Boxing', 'Tennis', 'Golf', 'Surfing', 'Volleyball', 'Netball', 'Cycling', 'Karate', 'Bowling', 'Skateboarding', 'Chess', 'Dominoes', 'Poker', 'Hide and Seek', 'Kite Flying', 'Marbles', 'Hopscotch', 'Skipping Rope', 'Track and Field', 'Fishing', 'Horse Racing', 'Wrestling', 'Hockey', 'Rugby', 'Baseball', 'Badminton'] },
  { id: 'music', name: 'Music & Dance', imp: true, words: ['Guitar', 'Piano', 'Drums', 'Violin', 'Trumpet', 'Saxophone', 'Microphone', 'Headphones', 'Karaoke', 'Concert', 'Choir', 'Rapper', 'Rock Band', 'Opera', 'Disco', 'Ballet', 'Salsa', 'Breakdancing', 'Moonwalk', 'Conga Line', 'Limbo', 'Tap Dancing', 'Air Guitar', 'Jukebox', 'Music Festival', 'Lullaby', 'National Anthem', 'Birthday Song', 'Drum Roll', 'Encore'] },
  { id: 'fantasy', name: 'Myths & Magic', imp: true, words: ['Dragon', 'Unicorn', 'Mermaid', 'Wizard', 'Witch', 'Ghost', 'Vampire', 'Werewolf', 'Zombie', 'Fairy', 'Giant', 'Troll', 'Genie', 'Magic Wand', 'Flying Carpet', 'Crystal Ball', 'Haunted House', 'Treasure Map', 'Pirate Ship', 'Time Machine', 'Invisibility Cloak', 'Superpower', 'Alien', 'UFO', 'Robot', 'Superhero', 'Sea Monster', 'Bigfoot', 'Tooth Fairy', 'Leprechaun'] },
  { id: 'movies', name: 'Movies & Characters', imp: false, words: ['Spider-Man', 'Batman', 'Superman', 'Wonder Woman', 'Shrek', 'Elsa', 'Moana', 'Simba', 'Mickey Mouse', 'SpongeBob', 'Harry Potter', 'Darth Vader', 'Yoda', 'The Hulk', 'Iron Man', 'Black Panther', 'Pikachu', 'Mario', 'Sonic', 'Barbie', 'Buzz Lightyear', 'Woody', 'Nemo', 'Dora', 'Peppa Pig', 'Scooby-Doo', 'The Grinch', 'Santa Claus', 'Tom and Jerry', 'Godzilla', 'King Kong', 'James Bond', 'Cinderella', 'Aladdin', 'Minions', 'Groot', 'Thanos', 'Olaf', 'Stitch', 'Garfield'] },
  { id: 'people', name: 'Famous People', imp: false, words: ['Nicki Minaj', 'Usain Bolt', 'Rihanna', 'Bob Marley', 'Beyoncé', 'Taylor Swift', 'Michael Jackson', 'Lionel Messi', 'Cristiano Ronaldo', 'Serena Williams', 'Albert Einstein', 'Barack Obama', 'Oprah', 'Mr Bean', 'Elvis Presley', 'Queen Elizabeth', 'Bill Gates', 'Elon Musk', 'Drake', 'Shakira', 'Michael Jordan', 'LeBron James', 'Bruno Mars', 'Lady Gaga', 'Will Smith', 'Dwayne Johnson', 'Charlie Chaplin', 'Ed Sheeran', 'Adele', 'Justin Bieber', 'Ariana Grande', 'Tom Cruise', 'Leonardo DiCaprio', 'Simone Biles', 'Roger Federer', 'Stephen Hawking', 'Gordon Ramsay', 'Snoop Dogg', 'Kim Kardashian', 'Mark Zuckerberg'] },
  { id: 'act', name: 'Act It Out', imp: false, words: ['Brushing Teeth', 'Riding a Bike', 'Swimming', 'Fishing', 'Juggling', 'Playing the Drums', 'Taking a Selfie', 'Driving a Bus', 'Chopping Wood', 'Flying a Kite', 'Sneezing', 'Sleeping', 'Crying', 'Laughing', 'Dancing', 'Boxing', 'Surfing', 'Cooking', 'Typing', 'Painting', 'Climbing', 'Running Late', 'Catching a Fly', 'Walking on Stilts', 'Playing Cricket', 'Milking a Cow', 'Brushing Hair', 'Doing Yoga', 'Lifting Weights', 'Opening a Gift'] },
  { id: 'trinidad', name: 'Trinidad & Tobago', imp: false, words: ['Doubles', 'Roti', 'Pelau', 'Callaloo', 'Bake and Shark', 'Pholourie', 'Aloo Pie', 'Corn Soup', 'Sorrel', 'Pastelle', 'Black Cake', 'Mauby', 'Steelpan', 'Moko Jumbie', "J'ouvert", 'Soca', 'Calypso', 'Panorama', 'Midnight Robber', 'Maxi Taxi', 'Parang', 'Divali', 'Hosay', 'Tassa', 'Maracas Bay', 'Pitch Lake', 'Port of Spain', 'Tobago', 'Pigeon Point', 'The Savannah', 'Caroni Swamp', 'Scarlet Ibis', 'Brian Lara', 'Machel Montano', 'Mighty Sparrow', 'Calypso Rose', 'Nicki Minaj', 'Papa Bois', 'Soucouyant', 'Douen'] },
  // The adults pack
  { id: 'party', name: 'Party Night', imp: true, adults: true, words: ['Rum Punch', 'Hangover', 'Shots', 'Bartender', 'Last Call', 'Tequila', 'Back Seat', 'Walk of Shame', 'Ex-Girlfriend', 'Ex-Boyfriend', 'Heartbreak', 'Strip Club', 'All-Inclusive', 'Champagne', 'Bouncer', 'VIP', 'Twerking', 'Phone Number', 'Morning After', 'Lipstick', 'Dutch Courage', 'Bottle Service', 'Dance Floor', 'Blackout', 'After Party', 'Club Promoter', 'Ice Bucket', 'Taxi Home', 'Beer Pong', 'Karaoke Night'] },
  { id: 'dating', name: 'Love & Dating', imp: true, adults: true, words: ['First Date', 'Flirting', 'Kiss', 'Honeymoon', 'Tinder', 'Love Bite', 'Blind Date', 'Pickup Line', 'Breakup', 'Proposal', 'Wedding Night', 'Side Chick', 'Sweetheart', 'Valentine', 'Lingerie', 'Booty Call', 'Couples Massage', 'Bubble Bath', 'Love Letter', 'Jealousy', 'Make Up', 'Candlelit Dinner', 'Slow Dance', 'Matchmaker', 'Ghosting', 'Friend Zone', 'Situationship', 'Engagement Ring', 'Love Song', 'Romance Novel'] },
];

// Who Am I: people, characters and things you can work out with yes-or-no questions.
const WHOAMI = [
  'Nicki Minaj|Nicki', 'Usain Bolt|Bolt', 'Rihanna', 'Ed Sheeran', 'Adele', 'Justin Bieber|Bieber', 'Tom Cruise', 'Leonardo DiCaprio|DiCaprio',
  'Bob Marley|Marley', 'Beyoncé|Beyonce', 'Taylor Swift', 'Michael Jackson', 'Lionel Messi|Messi', 'Cristiano Ronaldo|Ronaldo', 'Serena Williams|Serena',
  'Albert Einstein|Einstein', 'Barack Obama|Obama', 'Oprah|Oprah Winfrey', 'Mr Bean', 'Santa Claus|Santa', 'Spider-Man|Spiderman', 'Batman', 'Superman',
  'Wonder Woman', 'Shrek', 'Elsa', 'Moana', 'Simba', 'Mickey Mouse|Mickey', 'SpongeBob|Spongebob Squarepants', 'Harry Potter', 'Darth Vader', 'Yoda',
  'The Hulk|Hulk', 'Iron Man|Ironman', 'Pikachu', 'Mario|Super Mario', 'Sonic', 'Barbie', 'Buzz Lightyear|Buzz', 'Peppa Pig|Peppa', 'Scooby-Doo|Scooby',
  'The Grinch|Grinch', 'Cinderella', 'Aladdin', 'Godzilla', 'King Kong', 'James Bond|Bond', 'Tooth Fairy', 'Easter Bunny', 'Frankenstein', 'Pinocchio',
  'Simone Biles', 'Gordon Ramsay', 'Stephen Hawking|Hawking', 'Dog', 'Cat', 'Elephant', 'Giraffe', 'Penguin', 'Shark', 'Iguana', 'Kangaroo', 'Hummingbird',
  'Mosquito', 'Cockroach', 'Chicken', 'Goat', 'Crab', 'Octopus', 'Dinosaur|T-Rex', 'Hamburger|Burger', 'Coconut', 'Mango', 'Pizza', 'Ice Cream', 'Guitar',
  'Cricket Bat', 'Football', 'Bicycle|Bike', 'Airplane|Plane', 'Fridge|Refrigerator', 'Toothbrush', 'Umbrella', 'Hammock', 'Television|TV', 'Cellphone|Phone|Mobile Phone',
  'Teacher', 'Doctor', 'Pilot', 'Fisherman', 'Police Officer|Police', 'Firefighter', 'Chef', 'Astronaut', 'Pirate', 'Mermaid', 'Dragon', 'Unicorn',
  'Robot', 'Ghost', 'Vampire', 'Zombie', 'Snowman', 'Volcano', 'The Moon|Moon', 'The Sun|Sun', 'Rainbow', 'Lightning', 'Queen Elizabeth', 'Elvis Presley|Elvis',
  'Charlie Chaplin', 'Michael Jordan', 'LeBron James|LeBron', 'Drake', 'Shakira', 'Bruno Mars', 'Lady Gaga', 'Dwayne Johnson|The Rock', 'Elon Musk',
];
const WHOAMI_ADULTS = ['Bartender', 'Bouncer', 'Hangover', 'Rum Punch', 'Tinder', 'Your Ex|Ex', 'Bachelor Party', 'Wedding Night', 'Lingerie', 'Side Chick', 'Stripper', 'Love Bite'];

// Punchline: write the funniest answer.
const PROMPTS = [
  'The worst thing to hear from your bus driver', 'A terrible name for a pop song', 'What Grandma really keeps in her handbag', "The secret ingredient in Grandpa's famous stew",
  'Something you should never shout during a school play', 'The worst excuse for being late', 'A Halloween costume nobody asked for',
  'What a giraffe sees from up there', 'The worst new flavour of potato chips', 'A rejected name for a hurricane', 'Something you should never say to your mother-in-law',
  'The worst thing to find in your soup', 'A terrible slogan for a bank', 'What dogs are really barking about at 3 a.m.', 'The most useless superpower',
  'What the iguana in your yard is planning', 'A strange thing to bring to a beach party', 'The real reason the traffic is so bad', 'A bad name for a coffee shop',
  'The worst gift to bring to a Christmas party', 'A motivational quote from a very lazy cat', "Something you'd never hear at a wedding", 'The real reason the power went out',
  'A bad name for a fishing boat', 'The least popular Olympic sport', 'Something that would make a birthday party even louder', 'The worst thing to hear from the pilot',
  "A sign you've been at the party too long", 'What really happened to the last slice of pizza', "The title of the school principal's mixtape", 'A new rule for the road',
  'The worst thing to say at a job interview', 'What flamingos argue about', 'An unusual use for a coconut', 'The worst name for a pet goldfish',
  "Grandma's new hobby", 'A text you should never send to the family group chat', 'The real reason the kite got stuck in the tree', 'A terrible theme for a birthday party',
  'Something you should not do in the park', 'A product that should never have been invented', 'The worst advice from a fortune teller', "What the mosquito says before it bites",
  'A new name for the Moon', 'The worst sound to hear in a quiet church', "Something that's definitely not allowed on the plane", 'A terrible job for a sloth',
  'The secret to being a great athlete', 'What aliens think of Earth', 'A rejected flavour of snow cone', 'The worst reason to call the police', "What's really in the hot sauce",
  'The next big dance craze', "Something you'd never want to hear your dentist say", 'A terrible name for a superhero', 'The worst thing to find in your shoe',
  'What your fridge would say if it could talk', 'The best way to get rid of a ghost', "The weirdest thing in Uncle's car trunk", 'A bad excuse for not doing homework',
  'A terrible thing to yell at a football match', 'The worst ice cream flavour', 'The first thing a robot would do on holiday', "What the ice cream man knows that we don't",
  'A new law that would make everyone happy', 'The worst thing to say at a funeral', 'A strange thing to put on a pizza', 'The worst name for a racehorse',
  "Something you'd find in a wizard's backpack", 'The real reason dinosaurs went extinct', 'A terrible thing to hear from your barber', 'The worst theme park ride',
  'What a witch does on her day off', 'A sign that your neighbour is a vampire', 'The worst thing to do on a first day at school', 'A terrible name for a perfume',
  'A rejected Christmas carol', 'What cats are secretly planning', 'The real meaning of "five more minutes"', 'The worst place to hide a spare key', 'A terrible fortune cookie message',
  'A new holiday everyone should get off from work', 'The worst thing to forget on a beach trip', 'What the pigeon on the statue is thinking', "A terrible name for a bakery",
  'The worst thing to hear on the radio during a storm', 'The secret password to get into the VIP section', 'A bad thing to say when meeting the Queen', 'What the fish say about fishermen',
];
const PROMPTS_ADULTS = [
  'The worst pickup line to use at a club', 'What really happens at the music festival', 'A rejected flavour of vodka', 'The worst thing to say on a first date',
  "The most embarrassing thing in your search history", 'What the bachelor party really did in Vegas', 'The real reason he left the party early', 'The worst place for a first kiss',
  'A terrible name for a dating app', 'What your ex is doing right now', 'The worst thing to hear the morning after', 'A cheeky theme for a costume party',
  'What happens at the all-inclusive stays at the all-inclusive, except', 'The worst thing to say during a slow dance', 'A rejected Valentine\'s Day card message',
  'The worst text to send your boss at 2 a.m.', 'Something you should never say in the honeymoon suite', 'The worst thing to find in a hotel room', 'What really goes on in the taxi after midnight',
  'A terrible excuse for coming home at 6 a.m.', 'The worst thing to put in your dating profile', "The secret ingredient in Uncle's 'special' rum punch", 'A bad thing to shout during a wedding toast',
  'The worst nickname for your partner', 'The real reason the party got shut down', 'A terrible name for a cocktail', 'The most awkward thing to say to your crush',
  'What the bouncer has seen', 'The worst place to get a tattoo', 'A rejected name for a love song',
];

// Broken Telephone: first lines, for anyone who sends a blank one (and the stand-in players). Things you can draw, and get wrong.
const COMMESS_STARTS = [
  'A goat driving a bus', 'Auntie chasing a mosquito with a slipper', 'A man on stilts stuck in a tree', 'An iguana eating a sandwich', 'Grandma winning a dance-off',
  'A shark at a beach party', 'A dog playing the drums', 'A wizard on a skateboard', 'A crab wearing a tuxedo', 'A coconut with sunglasses',
  'A pirate selling hot dogs', 'A robot cutting the grass', 'The moon eating a mango', 'A chicken crossing the highway on a bicycle', 'A cat stuck in a hammock',
  'A snowman on the beach', 'An astronaut relaxing at the beach', 'A cow on the cricket pitch', 'A hummingbird drinking a milkshake', 'A mermaid in a traffic jam',
  'A dragon toasting marshmallows', 'A teacher fast asleep in class', 'A fisherman catching a boot', 'A cockroach flying at your face', 'A ghost at a disco',
  'A unicorn in the rain', 'A volcano making popcorn', 'Two pigeons fighting over a bread roll', 'A police officer directing ducks', 'A baby driving a bus',
  'A penguin on a hot day', 'Superman doing the laundry', 'A dentist with no teeth', 'An octopus playing football', 'A cake on fire',
  'A giraffe at the cinema', 'Uncle asleep in the rocking chair', 'A monkey stealing a phone', 'A vampire at the dentist', 'A whale in a swimming pool',
  'A man carrying a fridge up the stairs', 'A rooster crowing at midnight', 'A fish riding a wave', 'Somebody slipping on a banana peel', 'A pot of soup with legs',
];
const COMMESS_STARTS_ADULTS = [
  'A bachelor party in a limo', 'Somebody dancing on a table', 'The morning after the office party', 'A bouncer at a kids party', 'A first date gone very wrong',
  'Uncle after six rum punches', 'Somebody hiding from their ex at the club', "A hangover on New Year's Day", 'Two people kissing in the rain', 'A wedding cake falling over',
  'A drunk man arguing with a lamp post', 'Somebody sneaking home at 6 a.m.', 'A slow dance with a mannequin', 'Skinny dipping at midnight', 'A love letter to a bottle of rum',
];
