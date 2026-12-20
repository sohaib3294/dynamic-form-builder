// this function shows the popup when plus button is clicked
function showPopup() {
  document.getElementById("popup").style.display = "block";
}

// this function hides the popup
function hidePopup() {
  document.getElementById("popup").style.display = "none";
}

// this function adds an email field in the form
function addEmail() {
  var text = document.createElement("span");
  text.innerText = "Email: ";

  var input = document.createElement("input");
  input.type = "email";
  input.placeholder = "Enter email";

  var br = document.createElement("br");

  document.getElementById("myForm").appendChild(text);
  document.getElementById("myForm").appendChild(input);
  document.getElementById("myForm").appendChild(br);

  hidePopup();
}

// this function adds a checkbox in the form
function addCheckbox() {
  var input = document.createElement("input");
  input.type = "checkbox";

  var text = document.createElement("span");
  text.innerText = "Checkbox";

  var br = document.createElement("br");

  document.getElementById("myForm").appendChild(input);
  document.getElementById("myForm").appendChild(text);
  document.getElementById("myForm").appendChild(br);

  hidePopup();
}

// this function adds a radio button in the form
function addRadio() {
  var input = document.createElement("input");
  input.type = "radio";
  input.name = "option";

  var text = document.createElement("span");
  text.innerText = "Radio Button";

  var br = document.createElement("br");

  document.getElementById("myForm").appendChild(input);
  document.getElementById("myForm").appendChild(text);
  document.getElementById("myForm").appendChild(br);

  hidePopup();
}
