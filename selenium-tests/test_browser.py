from selenium import webdriver
from selenium.webdriver.chrome.options import Options


def test_chrome_launch():
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1920,1080")

    driver = webdriver.Chrome(options=options)

    try:
        driver.get(
            "data:text/html,<title>Zaiqa Selenium Test</title>"
        )

        assert driver.title == "Zaiqa Selenium Test"

        print("Chrome:", driver.capabilities["browserVersion"])
        print("ChromeDriver:",
              driver.capabilities["chrome"]["chromedriverVersion"])

        print("Browser launched successfully.")
    finally:
        driver.quit()
