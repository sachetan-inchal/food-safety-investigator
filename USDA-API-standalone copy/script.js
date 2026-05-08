const API_KEY = "5zzirH7SjQye0bPfgsapvutGhyETkqapO4ZUk6M3";

function getSelectedDataTypes() {
  const checkboxes = document.querySelectorAll(".type-filter:checked");
  return Array.from(checkboxes).map(cb => cb.value);
}

let debounceTimer;
let currentSuggestions = [];

const debounce = (callback, time) => {
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(callback, time);
};

async function handleInput(event) {
  const query = event.target.value.trim();
  console.log("Input detected:", query);
  const suggestionsBox = document.getElementById("suggestions");

  if (query.length < 2) {
    suggestionsBox.style.display = "none";
    return;
  }

  debounce(() => {
    console.log("Fetching suggestions for:", query);
    fetchSuggestions(query);
  }, 400);
}

async function fetchSuggestions(query) {
  try {
    const sortBy = document.getElementById("sortBy").value;
    const sortOrder = document.getElementById("sortOrder").value;

    const requestBody = {
      query: query,
      pageSize: 10,
      dataType: getSelectedDataTypes()
    };

    if (sortBy) {
      requestBody.sortBy = sortBy;
      requestBody.sortOrder = sortOrder;
    }

    const response = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
      }
    );
    const data = await response.json();
    const suggestionsBox = document.getElementById("suggestions");

    if (data.foods && data.foods.length > 0) {
      currentSuggestions = data.foods;
      suggestionsBox.innerHTML = data.foods.map((food, index) => {
        const displayName = food.brandName 
          ? `${food.description} - ${food.brandName}` 
          : food.description;
        return `
          <div class="suggestion-item" onclick="selectSuggestionByIndex(${index})">
              ${displayName} <small style="color: #888;">(${food.dataType})</small>
          </div>
        `;
      }).join("");
      suggestionsBox.style.display = "block";
    } else {
      suggestionsBox.style.display = "none";
    }
  } catch (error) {
    console.error("Suggestion error:", error);
  }
}

function selectSuggestionByIndex(index) {
  const food = currentSuggestions[index];
  if (food) {
    selectSuggestion(food.fdcId, food.description);
  }
}

function selectSuggestion(fdcId, name) {
  document.getElementById("foodInput").value = name;
  document.getElementById("suggestions").style.display = "none";
  searchFood(fdcId);
}

// Close suggestions when clicking outside
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-box")) {
    document.getElementById("suggestions").style.display = "none";
  }
});

async function searchFood(specificFdcId = null) {
  const foodInput = document.getElementById("foodInput");
  const foodName = foodInput.value.trim();
  document.getElementById("suggestions").style.display = "none";

  if (!foodName && !specificFdcId) {
    alert("Please enter a food item");
    return;
  }

  try {
    let fdcId = specificFdcId;

    const sortBy = document.getElementById("sortBy").value;
    const sortOrder = document.getElementById("sortOrder").value;

    const requestBody = {
      query: foodName,
      pageSize: 1,
      dataType: getSelectedDataTypes()
    };

    if (sortBy) {
      requestBody.sortBy = sortBy;
      requestBody.sortOrder = sortOrder;
    }

    if (!fdcId) {
      // STEP 1: Search food if no ID provided
      const searchResponse = await fetch(
        `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody)
        }
      );

      const searchData = await searchResponse.json();

      if (!searchData.foods || searchData.foods.length === 0) {
        alert("Food not found");
        return;
      }
      fdcId = searchData.foods[0].fdcId;
    }

    // STEP 2: Fetch FULL food details
    const detailsResponse = await fetch(
      `https://api.nal.usda.gov/fdc/v1/food/${fdcId}?api_key=${API_KEY}`
    );

    const food = await detailsResponse.json();

    displayFood(food);

  } catch (error) {
    console.error(error);
    alert("Error fetching data");
  }
}

function displayFood(food) {
  // Clear all previous data
  document.getElementById("foodTitle").innerHTML = "";
  document.getElementById("tableBody").innerHTML = "";
  document.getElementById("servings").innerHTML = "";
  document.getElementById("ingredients").innerHTML = "";
  document.getElementById("labelNutrients").innerHTML = "";

  const title = document.getElementById("foodTitle");

  title.innerHTML = `
        <h2>${food.description || "Unknown Food"}</h2>

        <div class="meta">
            <p><strong>FDC ID:</strong> ${food.fdcId || "N/A"}</p>
            <p><strong>Data Type:</strong> ${food.dataType || "N/A"}</p>
            <p><strong>Category:</strong> ${food.foodCategory?.description || "N/A"}</p>
            <p><strong>Brand:</strong> ${food.brandOwner || "N/A"}</p>
            <p><strong>Published:</strong> ${food.publicationDate || "N/A"}</p>
            <p><strong>GTIN/UPC:</strong> ${food.gtinUpc || "N/A"}</p>
        </div>
    `;

  const tableBody = document.getElementById("tableBody");

  // NUTRIENTS
  if (food.foodNutrients) {
    food.foodNutrients.forEach(nutrient => {
      const row = `
                <tr>
                    <td>${nutrient.nutrient?.name || "Unknown"}</td>
                    <td>${nutrient.amount ?? "N/A"}</td>
                    <td>${nutrient.nutrient?.unitName || ""}</td>
                </tr>
            `;
      tableBody.innerHTML += row;
    });
  }

  // PORTIONS
  if (food.foodPortions?.length) {
    const servingsDiv = document.getElementById("servings");
    servingsDiv.innerHTML = `
            <h3>Serving Sizes</h3>
            <ul>
                ${food.foodPortions.map(portion => `
                    <li>
                        ${portion.amount || ""} 
                        ${portion.measureUnit?.name || ""}
                        ${portion.modifier || ""}
                        (${portion.gramWeight || "?"} g)
                    </li>
                `).join("")}
            </ul>
        `;
  }

  // INGREDIENTS (Branded)
  if (food.ingredients) {
    const ingredientSection = document.createElement("div");
    ingredientSection.innerHTML = `
            <h3>Ingredients (Branded)</h3>
            <p>${food.ingredients}</p>
        `;
    document.getElementById("ingredients").appendChild(ingredientSection);
  }

  // INPUT FOODS (Survey/FNDDS Recipes)
  if (food.inputFoods?.length) {
    const inputSection = document.createElement("div");
    inputSection.innerHTML = `
            <h3>Recipe Components (Input Foods)</h3>
            <ul>
                ${food.inputFoods.map(item => `
                    <li><strong>${item.foodDescription}</strong> - ${item.amount} ${item.unitDescription || ""} (${item.weight}g)</li>
                `).join("")}
            </ul>
        `;
    document.getElementById("ingredients").appendChild(inputSection);
  }

  // FOOD ATTRIBUTES
  if (food.foodAttributes?.length) {
    const attrSection = document.createElement("div");
    attrSection.innerHTML = `
            <h3>Additional Attributes</h3>
            <ul>
                ${food.foodAttributes.map(attr => `
                    <li><strong>${attr.foodAttributeType?.name || "Attribute"}:</strong> ${attr.value}</li>
                `).join("")}
            </ul>
        `;
    document.getElementById("ingredients").appendChild(attrSection);
  }

  // LABEL NUTRIENTS
  if (food.labelNutrients) {
    const labelDiv = document.getElementById("labelNutrients");
    let html = `<h3>Label Nutrients</h3><ul>`;

    for (const key in food.labelNutrients) {
      const item = food.labelNutrients[key];
      html += `
                <li>
                    <strong>${key}</strong>: 
                    ${item.value || "N/A"} ${item.unit || ""}
                </li>
            `;
    }

    html += `</ul>`;
    labelDiv.innerHTML = html;
  }
}