
  const API_KEY ="";  //type your api key

  // Button ko select karte hain
  const searchBtn = document.getElementById('searchBtn');

  // addEventListener ke through click event par getWeather function call hota hai
  searchBtn.addEventListener('click', getWeather);

  // Ye function weather ki jankari fetch karta hai jab user search button dabaye
  async function getWeather() {
    // User jo city ka naam likha hai woh input box se nikal lete hain
    const city = document.getElementById('cityInput').value;
    // Jo result dikhana hai woh div ka reference le lete hain
    const resultDiv = document.getElementById('result');

    // Agar user ne kuch likha hi nahi to error message dikhao
    if (city === '') {
      // Red color ka error message dikhate hain agar input khali hai
      resultDiv.innerHTML = '<p style="color:red;">Sorry.. Write Here City Name!</p>';
      // Function se wapas aa jate hain aur age nahi badhte
      return;
    }

    // Loading message dikhate hain jab tak data fetch ho raha hai
    resultDiv.innerHTML = '<p>Loading...</p>';

    // Try block main API call karte hain aur errors handle karte hain
    try {
      // OpenWeatherMap API ka URL banate hain jisme city ka naam aur API key daala
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;
      // fetch() use karke API ko call karte hain aur response wait karte hain (await)
      const response = await fetch(url);

      // Agar response ok nahi hai (jaise city nahi mila) to error throw karte hain
      if (!response.ok) {
        // Error message ke saath exception throw karte hain
        throw new Error('City nahi mili');
      }

      // Response ko JSON format main convert karte hain
      const data = await response.json();

      // Sab weather ki data ko result div main dikhate hain formatted tarike se
      resultDiv.innerHTML = `
        <h3>${data.name}</h3>
        <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png">
        <h1>${Math.round(data.main.temp)}°C</h1>
        <p>${data.weather[0].description}</p>
        <p>Humidity: ${data.main.humidity}%</p>
      `;

    } catch (error) {
      // Agar koi error aaye to uska message red color main display karte hain
      resultDiv.innerHTML = `<p style="color:red;">Error: ${error.message}</p>`;
    }
  }