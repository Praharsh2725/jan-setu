export function assignDepartment(category) {
  const rules = {
    // Roads & footpaths — PWD
    Pothole: { department: "PWD (Roads)", slaDays: 5 },
    "Road Damage": { department: "PWD (Roads)", slaDays: 5 },
    "Broken Footpath": { department: "PWD (Roads)", slaDays: 4 },

    // Sanitation
    Garbage: { department: "Sanitation Department", slaDays: 2 },
    "Street Cleaning": { department: "Sanitation Department", slaDays: 2 },
    "Public Toilet": { department: "Sanitation Department", slaDays: 3 },

    // Electrical
    Streetlight: { department: "Electrical Department", slaDays: 3 },
    "Electricity Issue": { department: "Electrical Department", slaDays: 3 },

    // Traffic
    "Traffic Signal": { department: "Traffic Police Department", slaDays: 3 },
    "Illegal Parking": { department: "Traffic Police Department", slaDays: 3 },

    // Water supply
    Water: { department: "Water Supply Department", slaDays: 4 },
    "Water Leakage": { department: "Water Supply Department", slaDays: 3 },
    "Water Supply": { department: "Water Supply Department", slaDays: 4 },

    // Sewerage / drainage — urgent safety items get shorter SLA
    "Drainage / Sewage": { department: "Sewerage Department", slaDays: 4 },
    "Open Manhole": { department: "Sewerage Department", slaDays: 2 },

    // Environment & municipal health
    "Stray Animals": { department: "Municipal Health Department", slaDays: 5 },
    "Tree / Fallen Tree": { department: "Horticulture Department", slaDays: 3 },
    "Air Pollution": { department: "Pollution Control Board", slaDays: 7 },
    "Noise Pollution": { department: "Pollution Control Board", slaDays: 5 },

    // Enforcement
    Encroachment: { department: "Municipal Enforcement Department", slaDays: 7 },
    "Public Property Damage": { department: "Municipal Engineering Department", slaDays: 5 }
  };

  return (
    rules[category] || {
      department: "General Complaints",
      slaDays: 7
    }
  );
}