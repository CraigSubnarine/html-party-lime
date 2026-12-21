// Party Lime: the words, names and prompts. Family-friendly, with Trini flavour mixed in; adults: true marks the
// adults pack (on as a room setting). Written for this game. In Who Am I lists, '|' adds other accepted answers.

// Word categories: On Yuh Head plays any of them; Imposter uses the ones marked imp (simple things to give clues for).
const CATEGORIES = [
  { id: 'animals', name: 'Animals', imp: true, words: ['Dog', 'Cat', 'Elephant', 'Giraffe', 'Penguin', 'Kangaroo', 'Iguana', 'Parrot', 'Shark', 'Dolphin', 'Crab', 'Agouti', 'Manicou', 'Scarlet Ibis', 'Hummingbird', 'Cow', 'Goat', 'Chicken', 'Monkey', 'Lion', 'Tiger', 'Snake', 'Frog', 'Turtle', 'Octopus', 'Horse', 'Pig', 'Duck', 'Owl', 'Bat', 'Spider', 'Butterfly', 'Mosquito', 'Cockroach', 'Zebra', 'Camel', 'Bear', 'Rabbit', 'Whale', 'Lobster'] },
  { id: 'food', name: 'Trini Food', imp: true, words: ['Doubles', 'Roti', 'Pelau', 'Callaloo', 'Bake and Shark', 'Pholourie', 'Corn Soup', 'Saheena', 'Aloo Pie', 'Mango Chow', 'Sweet Bread', 'Black Cake', 'Sorrel', 'Ponche de Crème', 'Pastelle', 'Coconut Water', 'Kurma', 'Tamarind Ball', 'Currants Roll', 'Macaroni Pie', 'Buss Up Shut', 'Curry Duck', 'Oil Down', 'Geera Pork', 'Soursop', 'Bake and Saltfish', 'Coconut Drops', 'Sugar Cake', 'Red Mango', 'Chicken Foot', 'Souse', 'Cow Heel Soup', 'Fry Bake', 'Accra', 'Barfi', 'Snow Cone', 'Chadon Beni', 'Pepper Sauce', 'Peanut Punch', 'Mauby'] },
  { id: 'foods', name: 'Food & Drink', imp: true, words: ['Pizza', 'Hot Dog', 'Ice Cream', 'Popcorn', 'Pancakes', 'Spaghetti', 'Sandwich', 'Burger', 'French Fries', 'Cake', 'Watermelon', 'Banana', 'Pineapple', 'Coconut', 'Mango', 'Egg', 'Cheese', 'Chocolate', 'Cereal', 'Sushi', 'Soup', 'Salad', 'Coffee', 'Orange Juice', 'Milkshake', 'Doughnut', 'Cookie', 'Lollipop', 'Rice', 'Fried Chicken'] },
  { id: 'carnival', name: 'Carnival & Culture', imp: true, words: ['Steelpan', 'Moko Jumbie', "J'ouvert", 'Soca', 'Calypso', 'Jab Molassie', 'Midnight Robber', 'Dame Lorraine', 'Panorama', 'Dimanche Gras', 'Mas Camp', 'Road March', 'Wining', 'Fete', 'Liming', 'Maxi Taxi', 'Parang', 'Divali', 'Phagwah', 'Hosay', 'Tassa', 'Chutney', 'Cuatro', 'Baby Doll', 'Fancy Sailor', 'Blue Devil', 'Pierrot Grenade', 'Costume', 'Music Truck', 'Feathers', 'Glitter', 'Rum Punch', 'Kaiso Tent', 'Ole Mas', 'Steelband', 'Masquerade', 'Sailor Mas', 'Bele', 'Stick Fighting', 'Chantwell'] },
  { id: 'places', name: 'Places', imp: true, words: ['Maracas Bay', 'Pitch Lake', 'Port of Spain', 'San Fernando', 'Tobago', 'Pigeon Point', 'The Savannah', 'Caroni Swamp', 'Chaguaramas', 'Arima', 'Chaguanas', 'Nylon Pool', 'Paris', 'New York', 'London', 'The Beach', 'The Airport', 'A Hospital', 'A School', 'The Mall', 'A Rum Shop', 'The Market', 'A Church', 'The Zoo', 'Space', 'The Moon', 'A Volcano', 'The Desert', 'A Rainforest', 'A Cinema', 'A Library', 'A Gas Station', 'The North Pole', 'A Farm', 'A Bakery', 'A Swimming Pool', 'A Waterfall', 'An Island', 'A Castle', 'A Cave'] },
  { id: 'jobs', name: 'Jobs', imp: true, words: ['Doctor', 'Teacher', 'Police Officer', 'Firefighter', 'Pilot', 'Chef', 'Taxi Driver', 'Fisherman', 'Farmer', 'Nurse', 'Dentist', 'Barber', 'Mechanic', 'Lawyer', 'Judge', 'Astronaut', 'Plumber', 'Electrician', 'Soldier', 'Lifeguard', 'Photographer', 'DJ', 'Panman', 'Calypsonian', 'Doubles Man', 'Coconut Vendor', 'Postman', 'Vet', 'Waiter', 'Security Guard'] },
  { id: 'home', name: 'Around the House', imp: true, words: ['Fridge', 'Toothbrush', 'Pillow', 'Remote Control', 'Fan', 'Hammock', 'Broom', 'Mirror', 'Washing Machine', 'Kettle', 'Toaster', 'Television', 'Lamp', 'Sofa', 'Bed', 'Curtains', 'Shower', 'Clock', 'Cutlass', 'Mosquito Net', 'Bucket', 'Water Tank', 'Iron', 'Microwave', 'Ladder', 'Umbrella', 'Phone Charger', 'Door Mat', 'Calendar', 'Pot Spoon'] },
  { id: 'sports', name: 'Sports & Games', imp: true, words: ['Cricket', 'Football', 'Basketball', 'Swimming', 'Boxing', 'Tennis', 'Golf', 'Surfing', 'Volleyball', 'Netball', 'Cycling', 'Karate', 'Bowling', 'Skateboarding', 'Chess', 'Dominoes', 'All Fours', 'Hide and Seek', 'Kite Flying', 'Marbles', 'Hopscotch', 'Skipping Rope', 'Track and Field', 'Fishing', 'Horse Racing', 'Wrestling', 'Hockey', 'Rugby', 'Baseball', 'Badminton'] },
  { id: 'movies', name: 'Movies & Characters', imp: false, words: ['Spider-Man', 'Batman', 'Superman', 'Wonder Woman', 'Shrek', 'Elsa', 'Moana', 'Simba', 'Mickey Mouse', 'SpongeBob', 'Harry Potter', 'Darth Vader', 'Yoda', 'The Hulk', 'Iron Man', 'Black Panther', 'Pikachu', 'Mario', 'Sonic', 'Barbie', 'Buzz Lightyear', 'Woody', 'Nemo', 'Dora', 'Peppa Pig', 'Scooby-Doo', 'The Grinch', 'Santa Claus', 'Tom and Jerry', 'Godzilla', 'King Kong', 'James Bond', 'Cinderella', 'Aladdin', 'Minions', 'Groot', 'Thanos', 'Olaf', 'Stitch', 'Garfield'] },
  { id: 'people', name: 'Famous People', imp: false, words: ['Brian Lara', 'Machel Montano', 'Nicki Minaj', 'Bunji Garlin', 'Destra', 'Mighty Sparrow', 'Lord Kitchener', 'Ato Boldon', 'Hasely Crawford', 'Dwight Yorke', 'Keshorn Walcott', 'Usain Bolt', 'Rihanna', 'Bob Marley', 'Beyoncé', 'Taylor Swift', 'Michael Jackson', 'Lionel Messi', 'Cristiano Ronaldo', 'Serena Williams', 'Albert Einstein', 'Barack Obama', 'Oprah', 'Mr Bean', 'Elvis Presley', 'Queen Elizabeth', 'Bill Gates', 'Elon Musk', 'Drake', 'Shakira', 'Michael Jordan', 'LeBron James', 'Bruno Mars', 'Lady Gaga', 'Will Smith', 'Dwayne Johnson', 'Charlie Chaplin', 'Kees Dieffenthaller', 'Patrice Roberts', 'Calypso Rose'] },
  { id: 'act', name: 'Act It Out', imp: false, words: ['Brushing Teeth', 'Riding a Bike', 'Swimming', 'Fishing', 'Wining', 'Playing Steelpan', 'Taking a Selfie', 'Driving a Maxi Taxi', 'Chopping Coconut', 'Flying a Kite', 'Sneezing', 'Sleeping', 'Crying', 'Laughing', 'Dancing', 'Boxing', 'Surfing', 'Cooking', 'Typing', 'Painting', 'Climbing', 'Running Late', 'Catching a Fly', 'Walking on Stilts', 'Playing Cricket', 'Milking a Cow', 'Brushing Hair', 'Doing Yoga', 'Lifting Weights', 'Opening a Gift'] },
  { id: 'sayings', name: 'Trini Sayings', imp: false, words: ['Wha Yuh Sayin', 'Doh Study It', 'Lime', 'Bacchanal', 'Commess', 'Mamaguy', 'Picong', 'Jumbie', 'Steups', 'Tabanca', 'Bobol', 'Fete', 'Ol Talk', 'Maco', 'Fass', 'Lagniappe', 'Obzokee', 'Ah Coming', 'Wine', 'Just Now', 'Allyuh', 'Real Talk', 'Bazodee', 'Fuh Days', 'Leh We Go', 'Is Mas', 'Buss a Lime', 'Cheups', 'Wajang', 'Dotish'] },
  // The adults pack
  { id: 'party', name: 'Fete Night', imp: true, adults: true, words: ['Rum Punch', 'Hangover', 'Shots', 'Bartender', 'Last Lap', 'Bumper', 'Back Seat', 'Walk of Shame', 'Ex-Girlfriend', 'Ex-Boyfriend', 'Tabanca', 'Breakaway', 'All-Inclusive', 'Champagne', 'Bouncer', 'VIP', 'Wine and Go Down', 'Phone Number', 'Morning After', 'Lipstick', 'Dutch Courage', 'Bottle Service', 'Dance Floor', 'Blackout', 'After Party', 'Club Promoter', 'Ice Bucket', 'Taxi Home', 'Grab a Bumper', 'Fete Ticket'] },
  { id: 'dating', name: 'Love & Dating', imp: true, adults: true, words: ['First Date', 'Flirting', 'Kiss', 'Honeymoon', 'Tinder', 'Love Bite', 'Blind Date', 'Pickup Line', 'Breakup', 'Proposal', 'Wedding Night', 'Side Chick', 'Sweetheart', 'Valentine', 'Lingerie', 'Booty Call', 'Couples Massage', 'Bubble Bath', 'Love Letter', 'Jealousy', 'Make Up', 'Candlelit Dinner', 'Slow Dance', 'Matchmaker', 'Ghosting', 'Friend Zone', 'Situationship', 'Engagement Ring', 'Love Song', 'Romance Novel'] },
];

// Who Am I: people, characters and things you can work out with yes-or-no questions.
const WHOAMI = [
  'Brian Lara|Lara', 'Machel Montano|Machel', 'Nicki Minaj|Nicki', 'Mighty Sparrow|Sparrow', 'Lord Kitchener|Kitchener', 'Usain Bolt|Bolt', 'Rihanna',
  'Bob Marley|Marley', 'Beyoncé|Beyonce', 'Taylor Swift', 'Michael Jackson', 'Lionel Messi|Messi', 'Cristiano Ronaldo|Ronaldo', 'Serena Williams|Serena',
  'Albert Einstein|Einstein', 'Barack Obama|Obama', 'Oprah|Oprah Winfrey', 'Mr Bean', 'Santa Claus|Santa', 'Spider-Man|Spiderman', 'Batman', 'Superman',
  'Wonder Woman', 'Shrek', 'Elsa', 'Moana', 'Simba', 'Mickey Mouse|Mickey', 'SpongeBob|Spongebob Squarepants', 'Harry Potter', 'Darth Vader', 'Yoda',
  'The Hulk|Hulk', 'Iron Man|Ironman', 'Pikachu', 'Mario|Super Mario', 'Sonic', 'Barbie', 'Buzz Lightyear|Buzz', 'Peppa Pig|Peppa', 'Scooby-Doo|Scooby',
  'The Grinch|Grinch', 'Cinderella', 'Aladdin', 'Godzilla', 'King Kong', 'James Bond|Bond', 'Moko Jumbie', 'Midnight Robber', 'Papa Bois', 'Soucouyant',
  'La Diablesse', 'Douen', 'Anansi', 'Dog', 'Cat', 'Elephant', 'Giraffe', 'Penguin', 'Shark', 'Iguana', 'Scarlet Ibis|Ibis', 'Hummingbird', 'Mosquito',
  'Cockroach', 'Chicken', 'Goat', 'Crab', 'Octopus', 'Doubles', 'Roti', 'Pelau', 'Coconut', 'Mango', 'Pizza', 'Ice Cream', 'Steelpan', 'Cricket Bat',
  'Football', 'Maxi Taxi', 'Airplane|Plane', 'Fridge|Refrigerator', 'Toothbrush', 'Umbrella', 'Hammock', 'Television|TV', 'Cellphone|Phone|Mobile Phone',
  'Teacher', 'Doctor', 'Pilot', 'Fisherman', 'Police Officer|Police', 'Firefighter', 'Chef', 'Astronaut', 'Pirate', 'Mermaid', 'Dragon', 'Unicorn',
  'Robot', 'Ghost', 'Vampire', 'Zombie', 'Snowman', 'Volcano', 'The Moon|Moon', 'The Sun|Sun', 'Rainbow', 'Lightning', 'Queen Elizabeth', 'Elvis Presley|Elvis',
  'Charlie Chaplin', 'Michael Jordan', 'LeBron James|LeBron', 'Drake', 'Shakira', 'Bruno Mars', 'Lady Gaga', 'Dwayne Johnson|The Rock', 'Elon Musk',
];
const WHOAMI_ADULTS = ['Bartender', 'Bouncer', 'Hangover', 'Rum Punch', 'Tinder', 'Your Ex|Ex', 'Bachelor Party', 'Wedding Night', 'Lingerie', 'Side Chick', 'Stripper', 'Love Bite'];

// Picong: write the funniest answer. (Picong is Trini for teasing banter.)
const PROMPTS = [
  'The worst thing to hear from the maxi taxi driver', 'A terrible name for a soca song', 'What Tanty really keeps in her handbag', "The secret ingredient in Granny's pelau",
  'Something you should never shout during Panorama', "The worst excuse for being late (Trini time doesn't count)", 'A new Carnival costume nobody asked for',
  'What the Moko Jumbie sees from up there', 'The worst new flavour of doubles', 'A rejected name for a hurricane', 'Something you should never say to your mother-in-law',
  'The worst thing to find in your callaloo', 'A terrible slogan for a bank', 'What dogs are really barking about at 3 a.m.', 'The most useless superpower',
  'What the iguana in your yard is planning', 'A strange thing to bring to a beach lime', 'The real reason the traffic is so bad', 'A bad name for a rum shop',
  'The worst gift to bring to a parang', 'A motivational quote from a very lazy cat', "Something you'd never hear at a Trini wedding", 'The real reason the current went',
  'A bad name for a fishing boat', 'The least popular Olympic sport', 'Something that would make Carnival even louder', 'The worst thing to hear from the pilot',
  "A sign you've been liming too long", 'What really happened to the last roti in the fridge', "The title of the school principal's mixtape", 'A new rule for the road',
  'The worst thing to say at a job interview', 'What the scarlet ibis argues about', 'An unusual use for a coconut', 'The worst name for a pet goldfish',
  "Grandma's new hobby", 'A text you should never send to the family WhatsApp group', 'The real reason the kite got stuck in the tree', 'A terrible theme for a birthday party',
  'Something you should not do in the Savannah', 'A product that should never have been invented', 'The worst advice from a fortune teller', "What the mosquito says before it bites",
  'A new name for Tobago', 'The worst sound to hear in a quiet church', "Something that's definitely not allowed on the plane", 'A terrible job for a sloth',
  "The secret to Brian Lara's batting", 'What aliens think of Carnival', 'A rejected flavour of snow cone', 'The worst reason to call 999', "What's really in the pepper sauce",
  'The next big dance craze', "Something you'd never want to hear your dentist say", 'A terrible name for a superhero', 'The worst thing to find in your shoe',
  'What the steelpan would say if it could talk', 'The best way to get rid of a jumbie', "The weirdest thing in Uncle's car trunk", 'A bad excuse for not doing homework',
  'A terrible thing to yell at a cricket match', 'The worst ice cream flavour', 'The first thing a robot would do in Trinidad', 'What the doubles man knows that we don\'t',
  'A new law that would make everyone happy', 'The worst thing to say at a funeral', 'A strange thing to put on a pizza', 'The worst name for a racehorse',
  "Something you'd find in Papa Bois' backpack", 'The real reason dinosaurs went extinct', 'A terrible thing to hear from your barber', 'The worst theme park ride',
  'What the soucouyant does on her day off', 'A sign that your neighbour is a vampire', 'The worst thing to do on a first day at school', 'A terrible name for a rum',
  'A rejected Christmas carol', 'What cats are secretly planning', 'The real meaning of "just now"', 'The worst place to hide a spare key', 'A terrible fortune cookie message',
  'A new holiday everyone should get off from work', 'The worst thing to forget on a beach trip', 'What the pigeon on the statue is thinking', "A terrible name for a bakery",
  'The worst thing to hear on the radio during a storm', 'The secret password to get into the VIP section', 'A bad thing to say when meeting the Queen', 'What the fish say about fishermen',
];
const PROMPTS_ADULTS = [
  'The worst pickup line to use at a fete', 'What really happens in the mud at J\'ouvert', 'A rejected flavour of rum punch', 'The worst thing to say on a first date',
  "The most embarrassing thing in your search history", 'What the bachelor party really did at Maracas', 'The real reason he left the fete early', 'The worst thing to wine on',
  'A terrible name for a dating app', 'What your ex is doing right now', 'The worst thing to hear the morning after', 'A cheeky new Carnival band theme',
  'What happens at the all-inclusive stays at the all-inclusive, except', 'The worst thing to say during a slow dance', 'A rejected Valentine\'s Day card message',
  'The worst text to send your boss at 2 a.m.', 'Something you should never say in the honeymoon suite', 'The worst thing to find in a hotel room', 'What really goes on in the maxi after midnight',
  'A terrible excuse for coming home at 6 a.m.', 'The worst thing to put in your dating profile', "The secret ingredient in Uncle's 'special' rum punch", 'A bad thing to shout during a wedding toast',
  'The worst nickname for your partner', 'The real reason the party got shut down', 'A terrible name for a cocktail', 'The most awkward thing to say to your crush',
  'What the bouncer has seen', 'The worst place to get a tattoo', 'A rejected name for a love song',
];

// Commess: first lines, for anyone who sends a blank one (and the stand-in players). Things you can draw, and get wrong.
const COMMESS_STARTS = [
  'A goat driving a maxi taxi', 'Tanty chasing a mosquito with a slipper', 'A Moko Jumbie stuck in a tree', 'An iguana eating doubles', 'Grandma winning a dance-off',
  'A shark at the beach lime', 'A dog playing the steelpan', 'Papa Bois on a skateboard', 'A crab in a Carnival costume', 'A coconut with sunglasses',
  'A pirate selling roti', 'A robot cutting the grass', 'The moon eating a mango', 'A chicken crossing the highway on a bicycle', 'A cat stuck in a hammock',
  'A snowman in Trinidad', 'An astronaut liming at Maracas', 'A cow on the cricket pitch', 'A hummingbird drinking coconut water', 'A mermaid in a traffic jam',
  'A dragon toasting marshmallows', 'A teacher fast asleep in class', 'A fisherman catching a boot', 'A cockroach flying at your face', 'A ghost at a fete',
  'A unicorn in the rain', 'A volcano making popcorn', 'Two pigeons fighting over a bake', 'A police officer directing ducks', 'A baby driving a bus',
  'A penguin on a hot day', 'Superman doing the laundry', 'A dentist with no teeth', 'An octopus playing football', 'A cake on fire',
  'A giraffe at the cinema', 'Uncle asleep in the rocking chair', 'A monkey stealing a phone', 'A soucouyant at the dentist', 'A whale in a swimming pool',
  'A man carrying a fridge up the stairs', 'A rooster crowing at midnight', 'A fish riding a wave', 'Somebody slipping on a banana peel', 'A pot of pelau with legs',
];
const COMMESS_STARTS_ADULTS = [
  'A bachelor party in a maxi taxi', 'Somebody wining on a lamp post', 'The morning after J\'ouvert', 'A bouncer at a kiddies party', 'A first date gone very wrong',
  'Uncle after six rum punches', 'Somebody hiding from their ex at the fete', 'A hangover on Ash Wednesday', 'Two people kissing in the rain', 'A wedding cake falling over',
  'A drunk man arguing with a lamp post', 'Somebody sneaking home at 6 a.m.', 'A slow dance with a mannequin', 'Skinny dipping at Maracas', 'A love letter to a bottle of rum',
];
