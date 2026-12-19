(function () {
  "use strict";

  // Data shared by the existing vocabulary Question and Monster Battle registries.
  var mammals = [
    ["dog", "dogs"], ["cat", "cats"], ["rabbit", "rabbits"],
    ["horse", "horses"], ["cow", "cows"], ["pig", "pigs"],
    ["sheep"], ["goat", "goats"], ["monkey", "monkeys"],
    ["bear", "bears"], ["lion", "lions"], ["tiger", "tigers"],
    ["elephant", "elephants"], ["giraffe", "giraffes"], ["zebra", "zebras"],
    ["hippopotamus", "hippo", "hippos", "hippopotamuses", "hippopotami"],
    ["rhinoceros", "rhino", "rhinos", "rhinoceroses"],
    ["fox", "foxes"], ["wolf", "wolves"], ["deer"],
    ["weasel", "weasels"], ["raccoon dog", "raccoon dogs"],
    ["raccoon", "raccoons"], ["squirrel", "squirrels"],
    ["flying squirrel", "flying squirrels"]
  ];
  var reptiles = [
    ["snake", "snakes"], ["lizard", "lizards"], ["turtle", "turtles"],
    ["tortoise", "tortoises"], ["crocodile", "crocodiles"],
    ["alligator", "alligators"], ["chameleon", "chameleons"]
  ];
  var categoryOut = [
    ["bird", "birds"], ["eagle", "eagles"], ["owl", "owls"],
    ["duck", "ducks"], ["chicken", "chickens"], ["crow", "crows"],
    ["swan", "swans"], ["parrot", "parrots"], ["penguin", "penguins"],
    ["sparrow", "sparrows"], ["pigeon", "pigeons"], ["ostrich", "ostriches"],
    ["fish", "fishes"], ["shark", "sharks"], ["tuna", "tunas"],
    ["salmon", "salmons"], ["goldfish", "goldfishes"], ["trout", "trouts"],
    ["eel", "eels"], ["ray", "rays"], ["seahorse", "seahorses"],
    ["frog", "frogs"], ["toad", "toads"], ["salamander", "salamanders"],
    ["newt", "newts"], ["octopus", "octopuses", "octopi"],
    ["squid", "squids"], ["crab", "crabs"], ["shrimp", "shrimps"],
    ["jellyfish", "jellyfishes"], ["lobster", "lobsters"],
    ["butterfly", "butterflies"], ["ant", "ants"], ["bee", "bees"],
    ["spider", "spiders"]
  ];

  function entries(rows) {
    return rows.map(function (row) {
      return { canonical: row[0], aliases: row.slice(1) };
    });
  }

  WordDictionaryDatabase.register({
    id: "animals.mammals-reptiles.v1",
    entries: entries(mammals.concat(reptiles))
  });
  WordDictionaryDatabase.register({
    id: "animals.category-out.v1",
    entries: entries(categoryOut)
  });

  QuestionDatabase.register({
    id: "word.m005-animals",
    category: "word",
    prompt: "知っている動物の名前を英語で1つ言ってみよう！",
    answers: WordDictionaryDatabase.answers("animals.mammals-reptiles.v1"),
    success: "Great!",
    failure: "ごめんね、ピコの辞書にはないみたい。",
    hint: "dog"
  });
})();
