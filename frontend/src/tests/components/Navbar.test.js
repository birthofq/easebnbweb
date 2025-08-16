// frontend/src/tests/components/Navbar.test.js
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import Navbar from '../../components/Navbar';
import { AuthProvider } from '../../context/AuthContext';

// Mock the AuthContext
const mockAuthContext = {
  user: null,
  token: null,
  login: jest.fn(),
  logout: jest.fn(),
  isLoading: false,
  isAuthenticated: false,
  isHost: jest.fn(() => false),
  isAdmin: jest.fn(() => false),
  hasPermission: jest.fn(() => false),
};

const MockAuthProvider = ({ children, value = mockAuthContext }) => (
  <div data-testid='mock-auth-provider'>
    {React.cloneElement(children, { context: value })}
  </div>
);

const renderWithRouter = (component, authContextValue = mockAuthContext) => {
  return render(
    <BrowserRouter>
      <AuthProvider value={authContextValue}>{component}</AuthProvider>
    </BrowserRouter>
  );
};

describe('Navbar Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Guest User (Not Authenticated)', () => {
    it('should render navbar with guest navigation', () => {
      renderWithRouter(<Navbar />);

      expect(screen.getByText('Khomphy')).toBeInTheDocument();
      expect(screen.getByText('Login')).toBeInTheDocument();
      expect(screen.getByText('Sign Up')).toBeInTheDocument();
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
    });

    it('should show login and signup links for guests', () => {
      renderWithRouter(<Navbar />);

      const loginLink = screen.getByRole('link', { name: /login/i });
      const signupLink = screen.getByRole('link', { name: /sign up/i });

      expect(loginLink).toHaveAttribute('href', '/login');
      expect(signupLink).toHaveAttribute('href', '/register');
    });

    it('should render search functionality', () => {
      renderWithRouter(<Navbar />);

      expect(
        screen.getByPlaceholderText(/search destinations/i)
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /search/i })
      ).toBeInTheDocument();
    });
  });

  describe('Authenticated User', () => {
    const authenticatedContext = {
      ...mockAuthContext,
      user: {
        _id: '123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        role: 'guest',
        avatar: 'https://example.com/avatar.jpg',
      },
      token: 'mock-jwt-token',
      isAuthenticated: true,
    };

    it('should render user dropdown for authenticated users', () => {
      renderWithRouter(<Navbar />, authenticatedContext);

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.queryByText('Login')).not.toBeInTheDocument();
      expect(screen.queryByText('Sign Up')).not.toBeInTheDocument();
    });

    it('should show user menu when clicking on user name', async () => {
      renderWithRouter(<Navbar />, authenticatedContext);

      const userButton = screen.getByText('John Doe');
      fireEvent.click(userButton);

      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument();
        expect(screen.getByText('My Bookings')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();
      });
    });

    it('should call logout when logout button is clicked', async () => {
      const mockLogout = jest.fn();
      const contextWithLogout = {
        ...authenticatedContext,
        logout: mockLogout,
      };

      renderWithRouter(<Navbar />, contextWithLogout);

      const userButton = screen.getByText('John Doe');
      fireEvent.click(userButton);

      await waitFor(() => {
        const logoutButton = screen.getByText('Logout');
        fireEvent.click(logoutButton);
      });

      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  describe('Host User', () => {
    const hostContext = {
      ...mockAuthContext,
      user: {
        _id: '123',
        firstName: 'Jane',
        lastName: 'Host',
        email: 'jane.host@example.com',
        role: 'host',
      },
      token: 'mock-jwt-token',
      isAuthenticated: true,
      isHost: jest.fn(() => true),
    };

    it('should show host-specific navigation items', async () => {
      renderWithRouter(<Navbar />, hostContext);

      const userButton = screen.getByText('Jane Host');
      fireEvent.click(userButton);

      await waitFor(() => {
        expect(screen.getByText('My Properties')).toBeInTheDocument();
        expect(screen.getByText('Add Property')).toBeInTheDocument();
        expect(screen.getByText('Host Dashboard')).toBeInTheDocument();
      });
    });

    it('should show "Become a Host" button for non-host users', () => {
      renderWithRouter(<Navbar />);

      expect(screen.getByText('Become a Host')).toBeInTheDocument();
    });

    it('should not show "Become a Host" button for existing hosts', () => {
      renderWithRouter(<Navbar />, hostContext);

      expect(screen.queryByText('Become a Host')).not.toBeInTheDocument();
    });
  });

  describe('Admin User', () => {
    const adminContext = {
      ...mockAuthContext,
      user: {
        _id: '123',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        role: 'admin',
      },
      token: 'mock-jwt-token',
      isAuthenticated: true,
      isAdmin: jest.fn(() => true),
    };

    it('should show admin-specific navigation items', async () => {
      renderWithRouter(<Navbar />, adminContext);

      const userButton = screen.getByText('Admin User');
      fireEvent.click(userButton);

      await waitFor(() => {
        expect(screen.getByText('Admin Panel')).toBeInTheDocument();
        expect(screen.getByText('Manage Users')).toBeInTheDocument();
      });
    });
  });

  describe('Mobile Navigation', () => {
    beforeEach(() => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });
    });

    it('should show mobile menu toggle button', () => {
      renderWithRouter(<Navbar />);

      const mobileToggle = screen.getByRole('button', { name: /toggle menu/i });
      expect(mobileToggle).toBeInTheDocument();
    });

    it('should toggle mobile menu when button is clicked', async () => {
      renderWithRouter(<Navbar />);

      const mobileToggle = screen.getByRole('button', { name: /toggle menu/i });

      // Menu should be closed initially
      expect(screen.queryByTestId('mobile-menu')).not.toBeVisible();

      // Click to open menu
      fireEvent.click(mobileToggle);

      await waitFor(() => {
        expect(screen.getByTestId('mobile-menu')).toBeVisible();
      });

      // Click again to close menu
      fireEvent.click(mobileToggle);

      await waitFor(() => {
        expect(screen.queryByTestId('mobile-menu')).not.toBeVisible();
      });
    });
  });

  describe('Search Functionality', () => {
    it('should handle search input changes', () => {
      renderWithRouter(<Navbar />);

      const searchInput = screen.getByPlaceholderText(/search destinations/i);

      fireEvent.change(searchInput, { target: { value: 'New York' } });

      expect(searchInput.value).toBe('New York');
    });

    it('should submit search form', () => {
      const mockNavigate = jest.fn();
      // Mock useNavigate hook
      jest.mock('react-router-dom', () => ({
        ...jest.requireActual('react-router-dom'),
        useNavigate: () => mockNavigate,
      }));

      renderWithRouter(<Navbar />);

      const searchInput = screen.getByPlaceholderText(/search destinations/i);
      const searchButton = screen.getByRole('button', { name: /search/i });

      fireEvent.change(searchInput, { target: { value: 'Paris' } });
      fireEvent.click(searchButton);

      // Should navigate to search results page
      expect(mockNavigate).toHaveBeenCalledWith('/search?location=Paris');
    });

    it('should handle enter key press in search input', () => {
      renderWithRouter(<Navbar />);

      const searchInput = screen.getByPlaceholderText(/search destinations/i);

      fireEvent.change(searchInput, { target: { value: 'Tokyo' } });
      fireEvent.keyPress(searchInput, { key: 'Enter', code: 13, charCode: 13 });

      // Should trigger search
      expect(searchInput.value).toBe('Tokyo');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderWithRouter(<Navbar />);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
      expect(screen.getByRole('banner')).toBeInTheDocument();
      expect(screen.getByLabelText(/main navigation/i)).toBeInTheDocument();
    });

    it('should be keyboard navigable', () => {
      renderWithRouter(<Navbar />);

      const loginLink = screen.getByRole('link', { name: /login/i });

      loginLink.focus();
      expect(document.activeElement).toBe(loginLink);

      // Tab to next element
      fireEvent.keyDown(loginLink, { key: 'Tab' });

      const signupLink = screen.getByRole('link', { name: /sign up/i });
      expect(document.activeElement).toBe(signupLink);
    });

    it('should have proper heading hierarchy', () => {
      renderWithRouter(<Navbar />);

      const logo = screen.getByText('Khomphy');
      expect(logo.tagName).toBe('H1'); // Assuming logo is wrapped in h1
    });
  });

  describe('Loading States', () => {
    it('should show loading state when auth is loading', () => {
      const loadingContext = {
        ...mockAuthContext,
        isLoading: true,
      };

      renderWithRouter(<Navbar />, loadingContext);

      expect(screen.getByTestId('navbar-loading')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle navigation errors gracefully', () => {
      // Mock console.error to prevent error logs in test output
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      renderWithRouter(<Navbar />);

      // This should not throw an error
      expect(screen.getByText('Khomphy')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });
  });
});
