
"use client";
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calculator } from 'lucide-react';

const SimpleCalculator = () => {
  const [display, setDisplay] = useState('0');
  const [currentValue, setCurrentValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  const handleDigitClick = (digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const handleDecimalClick = () => {
    if (waitingForOperand) {
        setDisplay('0.');
        setWaitingForOperand(false);
        return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleClearClick = () => {
    setDisplay('0');
    setCurrentValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };
  
  const handleOperatorClick = (nextOperator: string) => {
    const inputValue = parseFloat(display);

    if (currentValue === null) {
      setCurrentValue(inputValue);
    } else if (operator) {
      const result = performCalculation();
      setDisplay(String(result));
      setCurrentValue(result);
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);
  };

  const performCalculation = (): number => {
    const inputValue = parseFloat(display);
    if (currentValue === null || operator === null) return inputValue;

    let result = 0;
    switch (operator) {
      case '+':
        result = currentValue + inputValue;
        break;
      case '-':
        result = currentValue - inputValue;
        break;
      case '*':
        result = currentValue * inputValue;
        break;
      case '/':
        result = currentValue / inputValue;
        break;
      default:
        result = inputValue;
    }
    return result;
  };

  const handleEqualsClick = () => {
    if (operator && currentValue !== null) {
      const result = performCalculation();
      setDisplay(String(result));
      setCurrentValue(result);
      setOperator(null);
      setWaitingForOperand(true);
    }
  };


  const buttons = [
    '7', '8', '9', '/',
    '4', '5', '6', '*',
    '1', '2', '3', '-',
    '0', '.', '=', '+',
  ];

  const handleButtonClick = (btn: string) => {
    if (!isNaN(parseInt(btn))) {
      handleDigitClick(btn);
    } else if (btn === '.') {
      handleDecimalClick();
    } else if (btn === '=') {
      handleEqualsClick();
    } else {
      handleOperatorClick(btn);
    }
  };

  return (
    <Card className="w-full max-w-xs mx-auto shadow-md mb-6">
      <CardHeader className="py-2 px-4 bg-muted/50 rounded-t-lg">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Calculator className="h-4 w-4 text-muted-foreground" />
            <span>Quick Calculator</span>
          </CardTitle>
      </CardHeader>
      <CardContent className="p-2">
        <Input 
            type="text" 
            value={display} 
            readOnly 
            className="h-12 text-2xl text-right font-mono bg-background mb-2" 
            aria-label="Calculator display"
        />
        <div className="grid grid-cols-4 gap-2">
          {buttons.map((btn) => (
            <Button
              key={btn}
              onClick={() => handleButtonClick(btn)}
              variant={isNaN(parseInt(btn)) && btn !== '.' ? 'secondary' : 'outline'}
              className="text-lg h-12"
            >
              {btn}
            </Button>
          ))}
        </div>
        <Button onClick={handleClearClick} variant="destructive" className="w-full mt-2 h-12 text-lg">
            Clear
        </Button>
      </CardContent>
    </Card>
  );
};

export default SimpleCalculator;
