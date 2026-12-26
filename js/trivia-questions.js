// Trivia race's question pool, by subject. Each line: the question|the right answer|three wrong ones. Settled facts only
// (nothing that changes with time, like current leaders or records that get broken).
const TRIVIA_TEXT = {
space: `What is the biggest planet in our solar system?|Jupiter|Saturn|Neptune|Earth
Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth
Which planet is known as the Red Planet?|Mars|Venus|Jupiter|Mercury
Which planet is famous for its bright rings?|Saturn|Mars|Venus|Mercury
Which is the hottest planet in our solar system?|Venus|Mercury|Mars|Jupiter
What is the name of our galaxy?|The Milky Way|Andromeda|The Whirlpool|The Sombrero
What is the Sun?|A star|A planet|A moon|A comet
What force keeps the planets going round the Sun?|Gravity|Magnetism|Friction|Wind
How long does the Earth take to go once round the Sun?|About a year|About a day|About a month|About a week
Who was the first person to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
Who was the first person to travel into space?|Yuri Gagarin|Neil Armstrong|Alan Shepard|John Glenn
In which year did people first walk on the Moon?|1969|1959|1972|1975
Which planet is farthest from the Sun?|Neptune|Uranus|Saturn|Jupiter
Which planet spins tipped over on its side?|Uranus|Mars|Venus|Jupiter
What is the path of one object round another in space called?|An orbit|An axis|A crater|An eclipse
What do we call it when the Moon blocks the Sun?|A solar eclipse|A lunar eclipse|An equinox|A solstice
Which planet has the Great Red Spot?|Jupiter|Mars|Saturn|Neptune
How many planets are in our solar system?|8|7|9|10
What are Saturn's rings mostly made of?|Ice and rock|Gas|Liquid water|Fire
What is a shooting star really?|A meteor|A falling star|A planet|A satellite`,
animals: `What is the tallest land animal?|Giraffe|Elephant|Camel|Ostrich
What is the largest animal alive?|Blue whale|African elephant|Whale shark|Giraffe
Which is the fastest land animal?|Cheetah|Lion|Horse|Greyhound
How many legs does a spider have?|8|6|10|12
How many legs does an insect have?|6|8|4|10
What do bees make?|Honey|Silk|Milk|Butter
What is a baby frog called?|Tadpole|Cub|Calf|Fry
Which bird cannot fly?|Penguin|Eagle|Swan|Parrot
What is the largest bird alive?|Ostrich|Emu|Eagle|Albatross
Which mammal can truly fly?|Bat|Flying squirrel|Colugo|Penguin
What is a baby kangaroo called?|Joey|Kit|Pup|Cub
What is a baby goat called?|Kid|Lamb|Foal|Calf
What is a baby horse called?|Foal|Calf|Kid|Cub
What is a baby swan called?|Cygnet|Gosling|Duckling|Chick
What is a group of lions called?|A pride|A herd|A pack|A flock
What is a group of wolves called?|A pack|A school|A swarm|A pride
What is a group of crows called?|A murder|A gaggle|A pod|A troop
Which animal is known for changing its colour?|Chameleon|Koala|Hedgehog|Beaver
Which animal builds dams?|Beaver|Otter|Mole|Badger
What do pandas mostly eat?|Bamboo|Fish|Eucalyptus|Grass
What do koalas mostly eat?|Eucalyptus leaves|Bamboo|Bananas|Insects
Which animal sleeps hanging upside down?|Bat|Owl|Sloth bear|Lemur
How many hearts does an octopus have?|3|1|2|4
Which of these is a marsupial?|Kangaroo|Otter|Rabbit|Hyena
Which of these is a mammal?|Dolphin|Shark|Tuna|Octopus
Which of these is a reptile?|Crocodile|Frog|Salamander|Toad
Which of these is an amphibian?|Frog|Lizard|Turtle|Snake
What does a caterpillar turn into?|A butterfly or moth|A beetle|A dragonfly|A bee
What is an animal that eats only plants called?|Herbivore|Carnivore|Omnivore|Insectivore
Which big cat has a mane?|Lion|Tiger|Leopard|Jaguar
What covers a fish's body?|Scales|Feathers|Fur|Wool
How do fish breathe?|Through gills|Through lungs only|Through their fins|Through their tails
Which animal carries its house on its back?|Snail|Ant|Worm|Frog
What is a female chicken called?|Hen|Rooster|Drake|Ewe
What is a male duck called?|Drake|Gander|Ram|Buck
What is a female sheep called?|Ewe|Sow|Mare|Doe
What is a young cat called?|Kitten|Puppy|Cub|Leveret
Which animal is famous for its black and white stripes?|Zebra|Giraffe|Leopard|Camel
Where do polar bears live?|The Arctic|The Antarctic|The Sahara|The Amazon
Which insect carries the germ that causes malaria?|Mosquito|Housefly|Bee|Ant
Which sea creature has a shell and can make pearls?|Oyster|Starfish|Jellyfish|Squid
How many arms does a typical starfish have?|5|4|7|10
Which animal has the longest neck?|Giraffe|Camel|Swan|Llama
What is an elephant's long nose called?|Trunk|Tusk|Snout|Horn`,
body: `Which organ pumps blood around the body?|Heart|Liver|Lungs|Kidney
Which organ do you use to breathe?|Lungs|Liver|Stomach|Kidneys
What is the largest organ of the human body?|Skin|Liver|Brain|Lungs
How many teeth does an adult usually have, counting wisdom teeth?|32|28|30|36
How many senses are people usually said to have?|5|4|6|7
What carries oxygen in your blood?|Red blood cells|White blood cells|Platelets|Plasma
Which cells help fight germs?|White blood cells|Red blood cells|Skin cells|Fat cells
Which part of the body controls everything else?|Brain|Heart|Stomach|Spine
Where is the thigh bone?|In the leg|In the arm|In the chest|In the head
What protects your brain?|Skull|Ribs|Pelvis|Spine
What protects your heart and lungs?|Ribs|Skull|Hips|Shins
What is the hard outer layer of a tooth called?|Enamel|Gum|Dentine|Root
Which vitamin does your skin make in sunlight?|Vitamin D|Vitamin C|Vitamin A|Vitamin K
Which vitamin are oranges well known for?|Vitamin C|Vitamin D|Vitamin B12|Vitamin K
Where is the smallest bone in your body?|In the ear|In the toe|In the nose|In the finger
What is the coloured part of the eye called?|Iris|Pupil|Cornea|Retina
Which organ cleans the blood and makes urine?|Kidney|Heart|Lung|Spleen
What joins muscles to bones?|Tendons|Veins|Nerves|Cartilage
How many chambers does the human heart have?|4|2|3|5
What is normal body temperature in Celsius, roughly?|37|32|42|27`,
science: `What gas do plants take in from the air?|Carbon dioxide|Oxygen|Helium|Hydrogen
Which gas do we need to breathe to live?|Oxygen|Nitrogen|Helium|Carbon dioxide
Which gas makes up most of the air?|Nitrogen|Oxygen|Carbon dioxide|Hydrogen
What is frozen water called?|Ice|Steam|Dew|Fog
At what temperature does water boil at sea level, in Celsius?|100|90|120|80
At what temperature does water freeze, in Celsius?|0|10|-10|32
What is H2O better known as?|Water|Salt|Sugar|Air
What is the hardest natural material?|Diamond|Iron|Granite|Quartz
Which metal is liquid at room temperature?|Mercury|Lead|Tin|Zinc
What is the process plants use to make food from light?|Photosynthesis|Digestion|Evaporation|Fermentation
What do magnets attract?|Iron|Wood|Glass|Plastic
What is water turning into vapour called?|Evaporation|Condensation|Freezing|Melting
What is the common name for sodium chloride?|Table salt|Sugar|Baking soda|Chalk
Who is famous for the theory of relativity?|Albert Einstein|Isaac Newton|Galileo|Charles Darwin
Who is famous for the theory of evolution by natural selection?|Charles Darwin|Albert Einstein|Louis Pasteur|Marie Curie
Which scientist is linked with a falling apple and gravity?|Isaac Newton|Galileo|Nikola Tesla|Thomas Edison
Who discovered penicillin?|Alexander Fleming|Louis Pasteur|Marie Curie|Joseph Lister
Which scientist won Nobel Prizes for work in both physics and chemistry?|Marie Curie|Albert Einstein|Isaac Newton|Rosalind Franklin
What travels fastest?|Light|Sound|A jet|A bullet
What do we call a scientist who studies rocks?|Geologist|Biologist|Astronomer|Botanist
What do we call a scientist who studies plants?|Botanist|Zoologist|Geologist|Chemist
What do we call a scientist who studies stars and planets?|Astronomer|Astrologer|Geographer|Meteorologist
What instrument measures temperature?|Thermometer|Barometer|Compass|Ruler
Which instrument shows which way is north?|Compass|Thermometer|Telescope|Stethoscope
What do you use to see very tiny things?|Microscope|Telescope|Periscope|Stethoscope
What is the centre of an atom called?|Nucleus|Electron|Shell|Core sample
How many colours are usually named in a rainbow?|7|5|6|9
What colour do you get by mixing blue and yellow paint?|Green|Purple|Orange|Brown
What colour do you get by mixing red and blue paint?|Purple|Green|Orange|Brown
What colour do you get by mixing red and yellow paint?|Orange|Purple|Green|Pink`,
geography: `How many continents are there, in the usual English count?|7|5|6|8
What is the largest ocean?|Pacific|Atlantic|Indian|Arctic
What is the smallest ocean?|Arctic|Indian|Atlantic|Southern
What is the highest mountain above sea level?|Everest|K2|Kilimanjaro|Denali
On which continent is the Sahara Desert?|Africa|Asia|Australia|South America
On which continent is the Amazon rainforest?|South America|Africa|Asia|Australia
On which continent is Egypt?|Africa|Asia|Europe|South America
Which is the largest country by area?|Russia|Canada|China|Brazil
Which is the smallest country in the world?|Vatican City|Monaco|Malta|San Marino
Which country is shaped like a boot?|Italy|Greece|Spain|Portugal
In which country are the pyramids of Giza?|Egypt|Mexico|Peru|Sudan
In which country is the Taj Mahal?|India|Pakistan|Iran|Turkey
In which country is Machu Picchu?|Peru|Mexico|Chile|Bolivia
In which country is the Great Barrier Reef?|Australia|Brazil|Indonesia|South Africa
In which country would you find Mount Fuji?|Japan|China|Nepal|Korea
In which city is the Eiffel Tower?|Paris|Rome|London|Berlin
In which city is the Colosseum?|Rome|Athens|Madrid|Istanbul
In which city is Big Ben?|London|Dublin|Edinburgh|Manchester
In which city is the Statue of Liberty?|New York|Washington|Boston|Chicago
Which country gave the Statue of Liberty to the United States?|France|Britain|Spain|Italy
What is the longest river in South America?|Amazon|Orinoco|Paraná|Magdalena
Which river flows through London?|Thames|Seine|Danube|Rhine
Which river flows through Paris?|Seine|Thames|Loire|Rhine
Which river is most linked with ancient Egypt?|Nile|Niger|Congo|Tigris
Which is the largest island in the world?|Greenland|Madagascar|Borneo|New Guinea
What is the imaginary line round the middle of the Earth?|The Equator|The Prime Meridian|The Tropic of Cancer|The Arctic Circle
Which country has a maple leaf on its flag?|Canada|Switzerland|Lebanon|Japan
Which country's flag is a red circle on white?|Japan|China|Turkey|Canada
Which country is home to the kiwi bird?|New Zealand|Australia|Fiji|South Africa
Which sea lies between Europe and Africa?|Mediterranean|Baltic|Caribbean|Red Sea
Which canal joins the Atlantic and Pacific oceans?|Panama Canal|Suez Canal|Erie Canal|Kiel Canal
Which canal joins the Mediterranean and the Red Sea?|Suez Canal|Panama Canal|Corinth Canal|Grand Canal
Which mountain range runs down the west of South America?|Andes|Rockies|Alps|Himalayas
In which mountain range is Everest?|Himalayas|Andes|Alps|Rockies
Which country is famous for tulips and windmills?|Netherlands|Belgium|Denmark|Sweden
Which is the only continent with no native ants?|Antarctica|Australia|Europe|Africa`,
history: `Which ship sank after hitting an iceberg in 1912?|Titanic|Lusitania|Bismarck|Mayflower
In which year did the Second World War end?|1945|1939|1950|1918
In which year did the First World War begin?|1914|1918|1939|1905
Who was the first President of the United States?|George Washington|Abraham Lincoln|Thomas Jefferson|John Adams
Which people built Machu Picchu?|The Inca|The Maya|The Aztec|The Romans
Which wall came down in 1989?|The Berlin Wall|The Great Wall|Hadrian's Wall|The Western Wall
Who was Cleopatra the queen of?|Egypt|Greece|Persia|Rome
Which empire was ruled by Julius Caesar's city?|Roman|Greek|Ottoman|Mongol
What did ancient Egyptians use to write on?|Papyrus|Parchment made of silk|Clay bricks only|Paper money
What were Egyptian kings called?|Pharaohs|Emperors|Tsars|Sultans
Who led the Mongol Empire at its start?|Genghis Khan|Attila|Alexander|Napoleon
Which French leader was defeated at Waterloo?|Napoleon|Louis XIV|Charlemagne|De Gaulle
Who became South Africa's first Black president?|Nelson Mandela|Desmond Tutu|Kofi Annan|Jomo Kenyatta
Who gave the speech "I have a dream"?|Martin Luther King Jr|Malcolm X|Nelson Mandela|John F Kennedy
Who is famous for nursing soldiers in the Crimean War with a lamp?|Florence Nightingale|Marie Curie|Rosa Parks|Amelia Earhart
Who refused to give up a bus seat in Montgomery in 1955?|Rosa Parks|Harriet Tubman|Maya Angelou|Coretta King
Who is credited with inventing the telephone?|Alexander Graham Bell|Thomas Edison|Nikola Tesla|Guglielmo Marconi
Which brothers made the first powered aeroplane flight?|The Wright brothers|The Lumière brothers|The Grimm brothers|The Marx brothers
In which year did Columbus first reach the Americas?|1492|1592|1392|1776
What did knights wear to protect themselves?|Armour|Togas|Kimonos|Tunics only
In which country did the Olympic Games begin?|Greece|Italy|Egypt|France
Which ancient people held gladiator fights in arenas?|Romans|Egyptians|Vikings|Aztecs
Where did the Vikings mostly come from?|Scandinavia|Africa|South America|India
In which year did the United States declare independence?|1776|1676|1876|1789`,
screen: `What is the name of the toy cowboy in Toy Story?|Woody|Buzz|Andy|Rex
What kind of fish is Nemo?|Clownfish|Goldfish|Angelfish|Pufferfish
What is the name of the snowman in Frozen?|Olaf|Sven|Kristoff|Hans
Which superhero is also known as Bruce Wayne?|Batman|Superman|Spider-Man|Iron Man
Which superhero is also known as Clark Kent?|Superman|Batman|The Flash|Thor
Which superhero is also known as Peter Parker?|Spider-Man|Ant-Man|Wolverine|Hawkeye
Which superhero is Tony Stark?|Iron Man|Captain America|Hulk|Black Panther
Which hammer-carrying hero is the god of thunder?|Thor|Loki|Odin|Hulk
What is the name of the lion cub in The Lion King?|Simba|Scar|Mufasa|Nala
What colour is Shrek?|Green|Blue|Brown|Purple
What animal is Shrek's talkative friend?|Donkey|Cat|Dragon|Mouse
Where does SpongeBob live?|In a pineapple|In a shell|In a boot|In a cave
What is SpongeBob's best friend?|A starfish|A crab|A squid|A snail
Which school does Harry Potter attend?|Hogwarts|Narnia|Xavier's|Rydell
What sport on broomsticks does Harry Potter play?|Quidditch|Polo|Lacrosse|Croquet
Which small green Jedi speaks backwards?|Yoda|Chewbacca|Grogu's dad|R2-D2
Who is Luke Skywalker's father?|Darth Vader|Obi-Wan|Han Solo|Yoda
What is the yellow electric Pokémon called?|Pikachu|Eevee|Charmander|Squirtle
What is Mario's job in the video games?|Plumber|Chef|Builder|Doctor
What colour is Sonic the Hedgehog?|Blue|Red|Green|Yellow
Who lives in the house with Tom the cat?|Jerry|Garfield|Felix|Sylvester
What food does Garfield love most?|Lasagne|Pizza|Sushi|Tacos
What is the dog's name in Scooby-Doo?|Scooby-Doo|Scrappy|Pluto|Snoopy
Who is Charlie Brown's dog?|Snoopy|Pluto|Goofy|Odie
What did Cinderella leave behind at the ball?|A glass slipper|A crown|A glove|A ring
What did Aladdin find in the cave?|A magic lamp|A magic mirror|A golden egg|A sword
What grows when Pinocchio lies?|His nose|His ears|His feet|His hair
Who fell asleep after pricking a finger on a spindle?|Sleeping Beauty|Snow White|Rapunzel|Belle
How many dwarfs does Snow White live with?|7|5|6|8
What is the name of the mermaid in The Little Mermaid?|Ariel|Aurora|Jasmine|Merida
In Finding Nemo, what is the forgetful blue fish called?|Dory|Marlin|Bubbles|Gill
What kind of animal is Winnie the Pooh?|Bear|Tiger|Pig|Rabbit
Which film features a giant ape climbing a tall building?|King Kong|Godzilla|Jaws|Jumanji
Which film is about a great white shark?|Jaws|Free Willy|Titanic|Up
Which film has dinosaurs in a theme park?|Jurassic Park|Jumanji|King Kong|Ice Age
In which film does a house fly away with balloons?|Up|Coco|Cars|Brave
In which film does a rat cook in Paris?|Ratatouille|Stuart Little|Flushed Away|Chef
Which secret agent is known as 007?|James Bond|Ethan Hunt|Jason Bourne|Austin Powers
What colour are the Minions?|Yellow|Blue|Green|Pink
What is the home country of Black Panther called?|Wakanda|Genovia|Zamunda|Latveria`,
music: `How many strings does a standard guitar have?|6|4|5|7
How many keys does a full-size piano have?|88|76|96|66
How many strings does a violin have?|4|3|5|6
Which instrument has black and white keys?|Piano|Flute|Drum|Trumpet
Which instrument do you blow into?|Trumpet|Cello|Harp|Tambourine
Which instrument do you play with sticks?|Drums|Flute|Violin|Banjo
Who is known as the King of Pop?|Michael Jackson|Elvis Presley|Prince|Stevie Wonder
Who is known as the King of Rock and Roll?|Elvis Presley|Chuck Berry|Buddy Holly|Little Richard
Which band were John, Paul, George and Ringo in?|The Beatles|The Rolling Stones|Queen|The Who
Who sang lead for Queen?|Freddie Mercury|Mick Jagger|David Bowie|Elton John
Which style of music is Bob Marley famous for?|Reggae|Country|Opera|Jazz
Which singer's fans are called Swifties?|Taylor Swift|Adele|Rihanna|Shakira
Which singer is from Barbados?|Rihanna|Adele|Shakira|Beyoncé
Which singer is from Colombia?|Shakira|Rihanna|Adele|Dua Lipa
How many players are in a quartet?|4|3|5|6
What do you call a person who leads an orchestra?|Conductor|Composer|Soloist|Producer
Which composer wrote famous music after losing his hearing?|Beethoven|Mozart|Bach|Vivaldi
Who composed The Four Seasons?|Vivaldi|Mozart|Chopin|Handel
Which dance is famous from Argentina?|Tango|Waltz|Ballet|Flamenco
Which dance is strongly linked with Spain?|Flamenco|Tango|Samba|Polka
Which dance is strongly linked with Brazil?|Samba|Flamenco|Waltz|Polka`,
sport: `How many players from one team are on a football (soccer) pitch?|11|9|10|12
In which sport do you score a slam dunk?|Basketball|Volleyball|Tennis|Cricket
How many rings are on the Olympic flag?|5|4|6|7
In tennis, what word means zero points?|Love|Nil|Duck|Blank
How many players from one team are on a basketball court?|5|6|7|4
How many players are on a volleyball team on court?|6|5|7|9
In which sport would you bowl a googly?|Cricket|Baseball|Bowling|Golf
In which sport do you hit a home run?|Baseball|Cricket|Rugby|Hockey
In which sport do you use a shuttlecock?|Badminton|Squash|Table tennis|Lacrosse
In which sport can you get a hole in one?|Golf|Snooker|Darts|Polo
In which sport is a puck used?|Ice hockey|Curling|Lacrosse|Polo
In which sport do you use a bow and arrow?|Archery|Fencing|Javelin|Shooting
In which sport do people fight with swords for points?|Fencing|Judo|Archery|Karate
What is the highest score with one dart?|60|50|20|25
How many holes are on a full golf course?|18|12|9|24
How often are the Summer Olympics usually held?|Every 4 years|Every 2 years|Every 5 years|Every 3 years
Which sport is Usain Bolt famous for?|Sprinting|Boxing|Swimming|Cricket
Which sport is Serena Williams famous for?|Tennis|Golf|Netball|Gymnastics
Which sport is Lionel Messi famous for?|Football|Tennis|Basketball|Cycling
Which sport is Michael Jordan famous for?|Basketball|Boxing|Golf|Athletics
Which sport is Simone Biles famous for?|Gymnastics|Swimming|Sprinting|Diving
Which sport is Michael Phelps famous for?|Swimming|Rowing|Diving|Cycling
Which sport was Muhammad Ali famous for?|Boxing|Wrestling|Judo|Football
Which piece in chess moves in an L shape?|Knight|Bishop|Rook|Queen
Which chess piece moves only diagonally?|Bishop|Rook|Knight|King
How many squares are on a chessboard?|64|49|81|100
How many cards are in a standard pack, without jokers?|52|48|54|50
How long is a marathon, roughly?|42 km|21 km|30 km|50 km`,
food: `What is the main ingredient in guacamole?|Avocado|Peas|Cucumber|Spinach
Sushi comes from which country?|Japan|China|Thailand|Vietnam
Pizza as we know it comes from which country?|Italy|France|Greece|United States
Which country are tacos from?|Mexico|Spain|Peru|Brazil
Which country is famous for croissants and baguettes?|France|Germany|Italy|Belgium
Paella is a famous dish from which country?|Spain|Portugal|Italy|Morocco
Kimchi is a famous food from which country?|Korea|Japan|China|Thailand
What is hummus mainly made from?|Chickpeas|Lentils|Potatoes|Almonds
What are raisins before they dry?|Grapes|Plums|Cherries|Dates
What are prunes before they dry?|Plums|Grapes|Figs|Apricots
Which fruit has its seeds on the outside?|Strawberry|Mango|Peach|Kiwi fruit
What is chocolate made from?|Cocoa beans|Coffee beans|Carob leaves|Vanilla pods
What is bread mostly made from?|Flour|Sugar|Butter|Eggs
What makes bread dough rise?|Yeast|Salt|Oil|Vinegar
Which is the main ingredient of an omelette?|Eggs|Flour|Rice|Potatoes
What is tofu made from?|Soybeans|Milk|Rice|Wheat
Which spice gives curry powder its yellow colour?|Turmeric|Cinnamon|Pepper|Cloves
What do you get when you churn cream?|Butter|Cheese|Yoghurt|Ice
Which fruit is a traditional ingredient of a Hawaiian pizza?|Pineapple|Mango|Apple|Banana
Which vegetable is said to make you cry when you cut it?|Onion|Carrot|Potato|Lettuce
What is the outer skin of a banana called?|Peel|Shell|Husk|Rind
Which nut is used to make marzipan?|Almond|Walnut|Cashew|Peanut
Which of these is a citrus fruit?|Orange|Apple|Pear|Plum
What is sushi rice usually wrapped in for a roll?|Seaweed|Lettuce|Banana leaf|Pastry`,
words: `Who wrote Romeo and Juliet?|William Shakespeare|Charles Dickens|Jane Austen|Mark Twain
Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Picasso|Van Gogh
Which artist famously cut off part of an ear?|Van Gogh|Monet|Dalí|Rembrandt
Who painted the ceiling of the Sistine Chapel?|Michelangelo|Raphael|Leonardo da Vinci|Donatello
Who wrote the Harry Potter books?|J K Rowling|Roald Dahl|C S Lewis|Enid Blyton
Who wrote Charlie and the Chocolate Factory?|Roald Dahl|Dr Seuss|A A Milne|Lewis Carroll
Who wrote Alice's Adventures in Wonderland?|Lewis Carroll|J M Barrie|Roald Dahl|Beatrix Potter
Who wrote The Cat in the Hat?|Dr Seuss|Eric Carle|Roald Dahl|Beatrix Potter
Who wrote A Christmas Carol?|Charles Dickens|Mark Twain|Oscar Wilde|Jane Austen
Who wrote Pride and Prejudice?|Jane Austen|Emily Brontë|Mary Shelley|Virginia Woolf
Who created the detective Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Ian Fleming|Bram Stoker
Who wrote Frankenstein?|Mary Shelley|Bram Stoker|Edgar Allan Poe|H G Wells
How many letters are in the English alphabet?|26|24|25|28
Which word means the opposite of "ancient"?|Modern|Old|Antique|Historic
What is a word that means the same as another called?|Synonym|Antonym|Homonym|Acronym
What is a word spelled the same backwards and forwards called?|Palindrome|Anagram|Rhyme|Pun
Which of these is a vowel?|E|R|T|S
What is the plural of "mouse"?|Mice|Mouses|Meese|Mousen
What is the plural of "goose"?|Geese|Gooses|Goosen|Geeses
How do you say "hello" in Spanish?|Hola|Bonjour|Ciao|Hallo
How do you say "thank you" in French?|Merci|Gracias|Danke|Grazie
How do you say "yes" in German?|Ja|Oui|Si|Da
Which punctuation mark ends a question?|Question mark|Full stop|Comma|Colon`,
numbers: `How many sides does a hexagon have?|6|5|7|8
How many sides does a pentagon have?|5|4|6|7
How many sides does an octagon have?|8|6|7|10
How many degrees are in a right angle?|90|45|180|360
How many degrees are in a full circle?|360|180|270|400
What do the angles in a triangle add up to?|180 degrees|90 degrees|270 degrees|360 degrees
What is 12 times 12?|144|124|132|154
What is 7 times 8?|56|54|48|64
What is 9 times 6?|54|56|45|63
What is half of 250?|125|115|150|105
What is 25% of 200?|50|25|40|75
Which is the smallest prime number?|2|1|3|5
How many minutes are in two hours?|120|100|140|200
How many seconds are in a minute?|60|100|30|90
How many hours are in a day?|24|12|20|36
How many days are in a leap year?|366|365|364|367
Which month has the fewest days?|February|April|June|November
How many weeks are in a year, roughly?|52|48|50|56
How many years are in a century?|100|10|1000|50
How many years are in a decade?|10|100|5|20
How many items are in a dozen?|12|10|13|20
How many metres are in a kilometre?|1000|100|500|10000
How many grams are in a kilogram?|1000|100|500|10
What is the Roman numeral for 10?|X|V|L|C
What is the Roman numeral for 50?|L|X|C|D
What is the Roman numeral for 100?|C|M|L|D
What is the square root of 81?|9|8|7|18
How many zeros are in one million?|6|5|7|9
What shape has three sides?|Triangle|Square|Circle|Oval
How many faces does a cube have?|6|4|8|12`,
everyday: `What colour is a traffic light's stop signal?|Red|Green|Amber|Blue
What do you call a doctor who treats animals?|Vet|Dentist|Surgeon|Chemist
What do you call a doctor who looks after teeth?|Dentist|Optician|Vet|Surgeon
Who checks your eyes for glasses?|Optician|Dentist|Chemist|Physio
Who flies an aeroplane?|Pilot|Captain of a ship|Conductor|Steward
What do you call a place where planes land?|Airport|Harbour|Depot|Station
What do you call a place where ships dock?|Harbour|Airport|Hangar|Garage
Where would you borrow a book?|Library|Bakery|Museum|Pharmacy
Which season comes after summer?|Autumn|Spring|Winter|Monsoon
Which season comes after winter?|Spring|Summer|Autumn|Dry season
In which direction does the Sun rise?|East|West|North|South
In which direction does the Sun set?|West|East|North|South
Which day comes after Tuesday?|Wednesday|Thursday|Monday|Friday
Which month comes after August?|September|October|July|November
What is the first month of the year?|January|March|December|September
On which date is New Year's Day?|1 January|31 December|25 December|14 February
On which date is Valentine's Day?|14 February|14 March|1 April|31 October
Which holiday is famous for carved pumpkins?|Halloween|Easter|Christmas|New Year
Which animal is said to deliver eggs at Easter?|Bunny|Reindeer|Stork|Owl
Which animals pull Santa's sleigh?|Reindeer|Horses|Huskies|Elk
What do you use to cut paper?|Scissors|Stapler|Ruler|Glue
What keeps food cold at home?|Fridge|Oven|Toaster|Kettle
What do you use to boil water for tea?|Kettle|Blender|Freezer|Grater
What do you wear on your feet?|Shoes|Gloves|Scarf|Belt
What do you wear on your hands to keep them warm?|Gloves|Socks|Hat|Tie
What do you hold over your head in the rain?|Umbrella|Ladder|Basket|Mirror
How many wheels does a tricycle have?|3|2|4|1
How many wheels does a unicycle have?|1|2|3|4
What powers a sailing boat?|Wind|Petrol|Steam|Coal
What do you call a book of maps?|Atlas|Dictionary|Almanac|Diary
What do you call a book of word meanings?|Dictionary|Atlas|Novel|Cookbook
What is a baby's bed with high sides called?|Cot|Hammock|Bunk|Bench
Which key on a keyboard makes a capital letter?|Shift|Space|Enter|Escape
What does "www" stand for in a web address?|World Wide Web|World Web Window|Wide Word Web|Web World Wide
What does a red cross on a white background stand for?|Medical help|No entry|Fire exit|Toilets
What shape is a stop sign in many countries?|Octagon|Triangle|Circle|Square
Which coin toss results are possible?|Heads or tails|Odds or evens|Left or right|Red or black
What do you call a group of stars that makes a picture?|Constellation|Galaxy|Cluster|Nebula
What do you call rain that falls as balls of ice?|Hail|Sleet|Frost|Mist
What do you call a very strong spinning wind that forms a funnel?|Tornado|Tsunami|Drought|Avalanche
What is a huge wave caused by an undersea earthquake called?|Tsunami|Tornado|Monsoon|Blizzard
What comes out of an erupting volcano?|Lava|Snow|Oil|Sand
What flashes in the sky during a storm?|Lightning|Rainbow|Aurora|Comet
What is the sound that follows lightning?|Thunder|Echo|Sonar|Static
What do you call a long time without rain?|Drought|Flood|Monsoon|Thaw
What do trees lose in autumn in cool countries?|Leaves|Roots|Trunks|Bark
What grows from an acorn?|Oak tree|Pine tree|Palm tree|Apple tree
What part of a plant takes in water from the soil?|Roots|Leaves|Petals|Stem tips
Which part of a flower is usually the most colourful?|Petals|Roots|Stem|Seeds
Which plant is famous for catching insects?|Venus flytrap|Sunflower|Cactus|Daisy
Which desert plant stores water and has spines?|Cactus|Fern|Orchid|Moss
Which flower turns to face the Sun when young?|Sunflower|Rose|Tulip|Lily
What do chickens lay?|Eggs|Seeds|Pups|Nuts
What do cows give that we drink?|Milk|Juice|Broth|Syrup
What do sheep give that we knit with?|Wool|Silk|Cotton|Linen
Which creature spins silk that we make cloth from?|Silkworm|Spider|Bee|Ant
Which plant gives us cotton?|Cotton plant|Flax|Hemp palm|Bamboo
What is glass mostly made from?|Sand|Wood|Clay|Coal
What is paper mostly made from?|Wood pulp|Sand|Oil|Wool`,
};
// Capital cities, by part of the world (the wrong answers come from the same part).
const TRIVIA_CAPITALS = [
  'Japan:Tokyo,China:Beijing,South Korea:Seoul,Thailand:Bangkok,Vietnam:Hanoi,India:New Delhi,Pakistan:Islamabad,Bangladesh:Dhaka,Nepal:Kathmandu,Philippines:Manila,Iran:Tehran,Iraq:Baghdad,Saudi Arabia:Riyadh,Jordan:Amman,Lebanon:Beirut,Cambodia:Phnom Penh,Mongolia:Ulaanbaatar,Afghanistan:Kabul,Qatar:Doha',
  'France:Paris,Germany:Berlin,Italy:Rome,Spain:Madrid,Portugal:Lisbon,Greece:Athens,Austria:Vienna,Belgium:Brussels,Netherlands:Amsterdam,Denmark:Copenhagen,Norway:Oslo,Sweden:Stockholm,Finland:Helsinki,Poland:Warsaw,Hungary:Budapest,Czechia:Prague,Ireland:Dublin,Iceland:Reykjavik,Russia:Moscow,Ukraine:Kyiv,Romania:Bucharest,Bulgaria:Sofia,Croatia:Zagreb,Serbia:Belgrade,Switzerland:Bern,Turkey:Ankara',
  'Canada:Ottawa,the United States:Washington DC,Mexico:Mexico City,Cuba:Havana,Jamaica:Kingston,the Bahamas:Nassau,Barbados:Bridgetown,Haiti:Port-au-Prince,Guatemala:Guatemala City,Costa Rica:San José,Brazil:Brasília,Argentina:Buenos Aires,Chile:Santiago,Peru:Lima,Colombia:Bogotá,Venezuela:Caracas,Ecuador:Quito,Uruguay:Montevideo,Paraguay:Asunción,Guyana:Georgetown,Suriname:Paramaribo',
  'Egypt:Cairo,Kenya:Nairobi,Nigeria:Abuja,Ghana:Accra,Ethiopia:Addis Ababa,Morocco:Rabat,Uganda:Kampala,Zambia:Lusaka,Zimbabwe:Harare,Senegal:Dakar,Angola:Luanda,Algeria:Algiers,Tunisia:Tunis,Rwanda:Kigali,Somalia:Mogadishu,Australia:Canberra,New Zealand:Wellington,Fiji:Suva',
];
const TRIVIA_SYMBOLS = 'Gold:Au,Silver:Ag,Iron:Fe,Copper:Cu,Tin:Sn,Lead:Pb,Zinc:Zn,Sodium:Na,Potassium:K,Calcium:Ca,Carbon:C,Oxygen:O,Hydrogen:H,Nitrogen:N,Helium:He,Neon:Ne,Magnesium:Mg,Aluminium:Al,Silicon:Si,Phosphorus:P,Sulfur:S,Chlorine:Cl,Mercury:Hg,Nickel:Ni,Uranium:U,Platinum:Pt';
