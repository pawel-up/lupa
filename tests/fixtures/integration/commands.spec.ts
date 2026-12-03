import { test } from '../../../src/testing/api.js'
import { mouse, keyboard, query, screenshot, emulation, cookies, fileChooser } from '../../../src/commands/index.js'

test.group('Browser Commands', (group) => {
  group.setup(() => {
    document.body.innerHTML = `
      <div id="test-container" style="padding: 20px;">
        <input type="text" id="test-input" />
        <select id="test-select">
          <option value="1">One</option>
          <option value="2">Two</option>
          <option value="3">Three</option>
        </select>
        <button id="test-button">Click Me</button>
        <div id="mouse-target" style="width: 100px; height: 100px; background: red;"></div>
      </div>
    `
    return () => {
      document.body.innerHTML = ''
    }
  })

  test('setViewport changes the window dimensions', async ({ assert }) => {
    await emulation.setViewport({ width: 800, height: 600 })
    assert.equal(window.innerWidth, 800)
    assert.equal(window.innerHeight, 600)

    // Reset viewport
    await emulation.setViewport({ width: 1024, height: 768 })
    assert.equal(window.innerWidth, 1024)
    assert.equal(window.innerHeight, 768)
  })

  test('emulateMedia changes the media features', async ({ assert }) => {
    await emulation.emulateMedia({ colorScheme: 'dark' })
    assert.isTrue(window.matchMedia('(prefers-color-scheme: dark)').matches)

    await emulation.emulateMedia({ colorScheme: 'light' })
    assert.isTrue(window.matchMedia('(prefers-color-scheme: light)').matches)
  })

  test('sendKeys types text into the focused element', async ({ assert }) => {
    const input = document.getElementById('test-input') as HTMLInputElement
    input.focus()

    await keyboard.type('Hello')
    assert.equal(input.value, 'Hello')

    // Test backspace using press
    await keyboard.press('Backspace')
    assert.equal(input.value, 'Hell')
  })

  test('keyboard class types, inserts text, and presses keys on the focused element', async ({ assert }) => {
    const input = document.getElementById('test-input') as HTMLInputElement
    input.value = ''
    input.focus()

    await keyboard.type('Hello')
    assert.equal(input.value, 'Hello')

    await keyboard.press('Backspace')
    assert.equal(input.value, 'Hell')

    await keyboard.insertText('嗨')
    assert.equal(input.value, 'Hell嗨')
  })

  test('locator pressSequentially types text into the targeted element', async ({ assert }) => {
    const input = document.getElementById('test-input') as HTMLInputElement
    input.value = ''

    await query({ css: '#test-input' }).pressSequentially('Hello Lupa', { delay: 10 })
    assert.equal(input.value, 'Hello Lupa')
  })

  test('sendMouse triggers click events on target', async ({ assert }) => {
    let clickCount = 0
    const btn = document.getElementById('test-button') as HTMLButtonElement
    btn.addEventListener('click', () => clickCount++)

    const rect = btn.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2

    // Move to button and click
    await mouse.move({ x, y })
    await mouse.click({ x, y }, { button: 'left' })

    assert.equal(clickCount, 1)

    // Clean up
    await mouse.reset()
  })

  test('mouse class triggers events on target', async ({ assert }) => {
    let clickCount = 0
    let lastEvent: MouseEvent | null = null
    const target = document.getElementById('mouse-target') as HTMLDivElement
    target.addEventListener('mousedown', (e) => {
      lastEvent = e
    })
    target.addEventListener('click', () => clickCount++)

    const rect = target.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2

    // Set position and click using mouse object
    await mouse.setPosition({ x, y })
    await mouse.click({ x, y })

    assert.equal(clickCount, 1)
    assert.isNotNull(lastEvent)
    assert.equal(lastEvent!.button, 0) // left click

    // Shift click using press
    lastEvent = null
    await mouse.press({ x, y }, { button: 'left', key: 'Shift' })
    assert.isNotNull(lastEvent)
    assert.isTrue(lastEvent!.shiftKey)

    // Reset mouse
    await mouse.reset()
  })

  test('locator selectOption selects an option and returns selected values', async ({ assert }) => {
    const select = document.getElementById('test-select') as HTMLSelectElement
    const loc = query({ css: '#test-select' })

    const result1 = await loc.selectOption('2')
    assert.equal(select.value, '2')
    assert.deepEqual(result1, ['2'])

    const result2 = await loc.selectOption('3')
    assert.equal(select.value, '3')
    assert.deepEqual(result2, ['3'])
  })

  test('screenshot.take takes page screenshot without throwing', async () => {
    await screenshot.take({ path: 'page-screenshot.png' })
  })

  test('screenshot.takeOf takes element screenshot without throwing', async () => {
    await screenshot.takeOf({ css: '#test-container' }, { path: 'element-screenshot.png' })
  })

  test('locator.screenshot takes element screenshot without throwing', async () => {
    const loc = query({ css: '#test-container' })
    await loc.screenshot({ path: 'locator-screenshot.png' })
  })

  test('emulation.setViewport changes the window dimensions', async ({ assert }) => {
    await emulation.setViewport({ width: 800, height: 600 })
    assert.equal(window.innerWidth, 800)
    assert.equal(window.innerHeight, 600)
  })

  test('emulation.emulateMedia changes the media features', async ({ assert }) => {
    await emulation.emulateMedia({ colorScheme: 'dark' })
    assert.isTrue(window.matchMedia('(prefers-color-scheme: dark)').matches)

    await emulation.emulateMedia({ colorScheme: 'light' })
    assert.isTrue(window.matchMedia('(prefers-color-scheme: light)').matches)
  })

  test('emulation geolocation and permission helper functions work', async ({ assert }) => {
    await emulation.grantPermissions(['geolocation'])
    await emulation.setGeolocation({ latitude: 52.52, longitude: 13.405 })

    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject)
    })
    assert.equal(pos.coords.latitude, 52.52)
    assert.equal(pos.coords.longitude, 13.405)

    await emulation.clearPermissions()
    await emulation.setGeolocation()
  })

  test('emulation.setOffline toggles browser offline state', async ({ assert }) => {
    await emulation.setOffline(true)
    assert.isFalse(navigator.onLine)
    await emulation.setOffline(false)
    assert.isTrue(navigator.onLine)
  })

  test('cookies class adds, gets, and clears cookies', async ({ assert }) => {
    // 1. Clear any existing cookies
    await cookies.clear()
    const initial = await cookies.getAll()
    assert.isArray(initial)

    // 2. Add some cookies
    await cookies.add([
      { name: 'test_cookie1', value: 'val1', domain: 'localhost', path: '/' },
      { name: 'test_cookie2', value: 'val2', domain: 'localhost', path: '/' },
    ])

    // 3. Get all cookies and assert their values
    const list = await cookies.getAll()
    const c1 = list.find((c) => c.name === 'test_cookie1')
    const c2 = list.find((c) => c.name === 'test_cookie2')
    assert.isDefined(c1)
    assert.isDefined(c2)
    assert.equal(c1!.value, 'val1')
    assert.equal(c2!.value, 'val2')

    // 4. Clear a specific cookie by name
    await cookies.clear({ name: 'test_cookie1' })
    const listAfterOneClear = await cookies.getAll()
    assert.isUndefined(listAfterOneClear.find((c) => c.name === 'test_cookie1'))
    assert.isDefined(listAfterOneClear.find((c) => c.name === 'test_cookie2'))

    // 5. Clear all remaining cookies
    await cookies.clear()
    const listAfterAllClear = await cookies.getAll()
    assert.isUndefined(listAfterAllClear.find((c) => c.name === 'test_cookie2'))
  })

  test('locator.setInputFiles uploads files directly', async ({ assert }) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.id = 'direct-file-input'
    document.body.appendChild(input)

    let changeCalled = false
    input.addEventListener('change', () => {
      changeCalled = true
    })

    try {
      await query({ css: '#direct-file-input' }).setInputFiles('package.json')
      assert.isTrue(changeCalled)
      assert.strictEqual(input.files?.length, 1)
      assert.strictEqual(input.files?.[0]?.name, 'package.json')
    } finally {
      input.remove()
    }
  })

  test('fileChooser intercepts native file chooser event', async ({ assert }) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.id = 'custom-file-input'
    document.body.appendChild(input)

    let changeCalled = false
    input.addEventListener('change', () => {
      changeCalled = true
    })

    try {
      const [fc] = await Promise.all([fileChooser.waitForEvent(), query({ css: '#custom-file-input' }).click()])

      assert.isFalse(fc.isMultiple)
      await fc.setFiles('package.json')
      assert.isTrue(changeCalled)
      assert.strictEqual(input.files?.length, 1)
      assert.strictEqual(input.files?.[0]?.name, 'package.json')
    } finally {
      input.remove()
    }
  })

  test('locator.dragTo performs HTML5 drag-and-drop with interpolated steps', async ({ assert }) => {
    const wrapper = document.createElement('div')
    wrapper.style.display = 'flex'
    wrapper.style.gap = '40px'

    const source = document.createElement('div')
    source.id = 'drag-source'
    source.draggable = true
    source.style.width = '60px'
    source.style.height = '60px'
    source.textContent = 'Drag'

    const target = document.createElement('div')
    target.id = 'drag-target'
    target.style.width = '80px'
    target.style.height = '80px'
    target.textContent = 'Drop'

    wrapper.append(source, target)
    document.body.appendChild(wrapper)

    let dragStarted = false
    let dragOverCount = 0
    let dropped = false
    let transferred = ''

    source.addEventListener('dragstart', (e) => {
      dragStarted = true
      e.dataTransfer?.setData('text/plain', 'payload')
    })
    target.addEventListener('dragover', (e) => {
      e.preventDefault()
      dragOverCount++
    })
    target.addEventListener('drop', (e) => {
      e.preventDefault()
      dropped = true
      transferred = e.dataTransfer?.getData('text/plain') ?? ''
    })

    try {
      await query({ css: '#drag-source' }).dragTo(query({ css: '#drag-target' }), { steps: 5 })
      assert.isTrue(dragStarted)
      assert.isAbove(dragOverCount, 0)
      assert.isTrue(dropped)
      assert.equal(transferred, 'payload')
    } finally {
      wrapper.remove()
    }
  })
})
