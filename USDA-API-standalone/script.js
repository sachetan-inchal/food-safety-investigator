const API_KEY = "5zzirH7SjQye0bPfgsapvutGhyETkqapO4ZUk6M3";

async function searchFood() {

  const foodName = document.getElementById("foodInput").value;

  if (!foodName) {
    alert("Please enter a food item");
    return;
  }

  try {

    // Search food item
    const searchResponse = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?query=${foodName}&api_key=${API_KEY}`
    );

    const searchData = await searchResponse.json();

    if (!searchData.foods || searchData.foods.length === 0) {
      alert("Food not found");
      return;
    }

    // Get first matching food
    const food = searchData.foods[0];

    document.getElementById("foodTitle").innerHTML =
      food.description;

    // Nutrients
    const nutrients = food.foodNutrients;

    const tableBody = document.getElementById("tableBody");

    tableBody.innerHTML = "";

    nutrients.forEach(nutrient => {

      const row = `
        <tr>
          <td>${nutrient.nutrientName}</td>
          <td>${nutrient.value}</td>
          <td>${nutrient.unitName}</td>
        </tr>
      `;

      tableBody.innerHTML += row;
    });

  } catch (error) {

    console.error(error);
    alert("Error fetching data");

  }
}