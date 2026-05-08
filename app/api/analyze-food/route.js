import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { foodName, category, brand, ingredientsStatement, nutrients } = await request.json();

    const systemPrompt = `You are a Food Scientist and Nutritional Investigator. 
Your task is to analyze food data and provide a detailed, realistic health impact report in JSON format.
Analyze the following food:
- Name: ${foodName}
- Category: ${category}
- Brand: ${brand}
- Ingredients Statement: ${ingredientsStatement || 'Not available'}
- Key Nutrients: ${JSON.stringify(nutrients)}

### RESPONSE FORMAT (STRICT JSON ONLY):
{
  "description": "A professional 2-3 sentence overview of the food and its primary health considerations.",
  "overallRisk": 0.0,
  "origin": "Likely country or region of origin or 'Global'",
  "nutrition": {
    "vitamins": {
      "Vitamin A": 0,
      "Vitamin C": 0,
      "Vitamin D": 0,
      "Vitamin B12": 0,
      "Iron": 0,
      "Calcium": 0,
      "Potassium": 0,
      "Magnesium": 0
    }
  },
  "ingredients": [
    {
      "name": "Specific Ingredient Name",
      "amount": "Approximate amount per 100g or serving",
      "risk": "low" | "medium" | "high",
      "description": "Brief medical explanation of why it has this risk level."
    }
  ],
  "affectedOrgans": [
    {
      "organ": "heart" | "liver" | "kidney" | "stomach" | "intestines" | "brain" | "pancreas" | "blood" | "bones" | "muscles" | "skin" | "eyes" | "thyroid",
      "severity": 0,
      "reason": "Specific biological reason for this impact based on ingredients/nutrients."
    }
  ],
  "alternatives": [
    {
      "original": "Name of problematic ingredient",
      "replacement": "Healthier alternative",
      "benefit": "Reason why it is better",
      "improvementScore": 0
    }
  ],
  "graphRelations": [
    { "from": "Food Name", "to": "Ingredient/Nutrient", "type": "contains" | "provides" },
    { "from": "Ingredient/Nutrient", "to": "Organ", "type": "affects" | "protects" }
  ]
}

### CRITICAL RULES:
1. Return ONLY the JSON object. No markdown, no commentary.
2. **RISK CALCULATION**: The "overallRisk" score (0.0 to 10.0) must reflect the health impact. 
   - 0.0-2.0: Whole foods, nutrient-dense (e.g., Apple, Broccoli).
   - 2.0-5.0: Minimally processed, some sugar/salt.
   - 5.0-8.0: Highly processed, high sodium/sugar/saturated fat (e.g., Fast food, Pizza, Chips).
   - 8.0-10.0: Hazardous ingredients, excessive chemicals, or ultra-processed (e.g., Soda, Instant Noodles).
3. In the "nutrition.vitamins" section, provide PREDICTED % Daily Values (0-100) based on typical values for this food item. 
4. If the ingredients statement is missing, infer the likely ingredients based on the food name and category.
5. Be scientifically accurate. Use the latest nutritional research.
6. Ensure the graphRelations connect the food to its parts, and those parts to the organs they impact.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: "Analyze: " + foodName }
        ],
        temperature: 0.1,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Groq API Error:", error);
      return NextResponse.json({ error: "Failed to analyze food" }, { status: 500 });
    }

    const data = await response.json();
    const analysis = JSON.parse(data.choices[0].message.content);

    return NextResponse.json(analysis);
  } catch (error) {
    console.error("API Route Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
