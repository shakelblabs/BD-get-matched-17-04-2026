$(function () {
  // 1. Define your categories and their corresponding subcategories
  var directoryData = {
    Doctor: [
      "Surgeon",
      "Neurologist",
      "Cardiologist",
      "Pediatrician",
      "General Practitioner",
    ],
    Engineer: [
      "Software Engineer",
      "Mechanical Engineer",
      "Civil Engineer",
      "Electrical Engineer",
    ],
    "Home Services": ["Plumber", "Electrician", "Carpenter", "HVAC Technician"],
  };

  // Grab the select elements
  var $categorySelect = $("#categorySelect");
  var $subcategorySelect = $("#subcategorySelect");

  // 2. Populate the main Category dropdown on page load
  $.each(directoryData, function (categoryName, subcategoriesArray) {
    $categorySelect.append(
      $("<option></option>").val(categoryName).text(categoryName),
    );
  });

  // 3. Listen for changes on the Category dropdown
  $categorySelect.on("change", function () {
    var selectedCategory = $(this).val();

    // Clear the subcategory dropdown and reset default option
    $subcategorySelect
      .empty()
      .append('<option value="">Select Subcategory...</option>');

    if (selectedCategory) {
      // If a valid category is selected, enable the subcategory dropdown
      $subcategorySelect.prop("disabled", false);

      // Get the specific subcategories for the chosen category
      var matchingSubcategories = directoryData[selectedCategory];

      // Loop through them and add them as options
      $.each(matchingSubcategories, function (index, subcategoryName) {
        $subcategorySelect.append(
          $("<option></option>").val(subcategoryName).text(subcategoryName),
        );
      });
    } else {
      // If the user goes back to "Select Category...", disable the subcategory dropdown again
      $subcategorySelect.prop("disabled", true);
    }
  });
});
