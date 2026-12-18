import os
import uuid
from pathlib import Path
from urllib.parse import urlparse

import pytest

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = os.environ["ZAIQA_BASE_URL"].rstrip("/")

Path("screenshots").mkdir(exist_ok=True)


@pytest.fixture
def browser():
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1920,1080")

    driver = webdriver.Chrome(options=options)
    driver.set_page_load_timeout(30)

    yield driver

    driver.quit()


def wait_visible(browser, selector):
    return WebDriverWait(browser, 20).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, selector)
        )
    )


def screenshot(browser, name):
    assert browser.save_screenshot(
        f"screenshots/{name}.png"
    )


def test_01_homepage(browser):
    browser.get(BASE_URL)

    wait_visible(browser, 'a[href="/menu"]')

    assert "zaiqa" in browser.title.lower()
    assert "zaiqa" in browser.find_element(
        By.TAG_NAME, "body"
    ).text.lower()

    screenshot(browser, "01-homepage")


def test_02_menu_navigation(browser):
    browser.get(BASE_URL)

    menu = WebDriverWait(browser, 20).until(
        EC.element_to_be_clickable(
            (By.CSS_SELECTOR, 'a[href="/menu"]')
        )
    )

    menu.click()

    WebDriverWait(browser, 20).until(
        lambda d: urlparse(d.current_url).path == "/menu"
    )

    wait_visible(browser, 'a[href^="/dish/"]')

    screenshot(browser, "02-menu")


def test_03_dish_details(browser):
    browser.get(f"{BASE_URL}/dish/6")

    WebDriverWait(browser, 20).until(
        lambda d: "Chicken Karahi (Full)" in
        d.find_element(By.TAG_NAME, "body").text
    )

    screenshot(browser, "03-dish-details")


def test_04_login_form(browser):
    browser.get(f"{BASE_URL}/login")

    wait_visible(browser, 'input[type="email"]')
    wait_visible(browser, 'input[type="password"]')
    wait_visible(browser, 'button[type="submit"]')

    assert "Welcome back to Zaiqa" in browser.find_element(
        By.TAG_NAME, "body"
    ).text

    screenshot(browser, "04-login")


def test_05_invalid_login(browser):
    browser.get(f"{BASE_URL}/login")

    email = wait_visible(browser, 'input[type="email"]')
    password = wait_visible(browser, 'input[type="password"]')

    email.send_keys(
        f"selenium-{uuid.uuid4().hex}@example.invalid"
    )
    password.send_keys("InvalidTestPassword123!")

    browser.find_element(
        By.CSS_SELECTOR, 'button[type="submit"]'
    ).click()

    error = wait_visible(browser, ".error-box")

    assert error.text.strip()
    assert urlparse(browser.current_url).path == "/login"

    password.clear()
    email.clear()

    screenshot(browser, "05-invalid-login")


def test_06_registration_page(browser):
    browser.get(f"{BASE_URL}/register")

    wait_visible(browser, 'input[type="email"]')
    wait_visible(browser, 'input[type="password"]')
    wait_visible(browser, 'button[type="submit"]')

    screenshot(browser, "06-registration")


def test_07_protected_cart(browser):
    browser.get(f"{BASE_URL}/cart")

    WebDriverWait(browser, 20).until(
        lambda d: urlparse(d.current_url).path == "/login"
    )

    wait_visible(browser, 'input[type="email"]')

    screenshot(browser, "07-protected-cart")


def test_08_protected_admin(browser):
    browser.get(f"{BASE_URL}/admin")

    WebDriverWait(browser, 20).until(
        lambda d: urlparse(d.current_url).path == "/login"
    )

    wait_visible(browser, 'input[type="email"]')

    screenshot(browser, "08-protected-admin")
